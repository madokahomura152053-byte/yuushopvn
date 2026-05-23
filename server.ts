import express from "express";
import { createServer as createViteServer } from "vite";
import mysql from "mysql2/promise";
import cors from "cors";
import axios from "axios";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import multer from "multer";
import sharp from "sharp";
import * as ftp from "basic-ftp";
import { Readable } from "stream";
import { GoogleGenAI, Type } from "@google/genai";
import crypto from "crypto";
import cron from "node-cron";
import * as cheerio from "cheerio";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const archiver = require("archiver");

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import * as XLSX from 'xlsx';

// Local Memory-backed Database fallback representation to keep development environment offline-ready and stable.
const DB_FILE = path.join(process.cwd(), 'database_fallback.json');

let localDb: any = {
  users: [],
  website_themes: [],
  products: [],
  product_categories: [],
  brands: [],
  warehouses: [],
  customers: [],
  customer_groups: [],
  orders: [],
  customer_orders: [],
  customer_order_items: [],
  media: [],
  posts: [],
  post_categories: [],
  static_pages: [],
  gsheet_sync_configs: [],
  system_settings: [],
  product_videos: [],
  order_requests: [],
  conversations: [],
  messages: []
};

// Ensure default admin & theme exist
const ensureDefaults = () => {
  if (!Array.isArray(localDb.users)) localDb.users = [];
  if (localDb.users.length === 0) {
    localDb.users.push({
      id: 1,
      username: 'admin',
      email: 'admin@yuushop.vn',
      password: '', // default empty, admin123 handles it
      role: 'admin',
      created_at: new Date()
    });
  }
  if (!Array.isArray(localDb.website_themes)) localDb.website_themes = [];
  if (localDb.website_themes.length === 0) {
    localDb.website_themes.push({
      id: 1,
      name: "Default Theme",
      primary_color: "#4f46e5",
      secondary_color: "#0f172a",
      background_color: "#f8fafc",
      font_sans: "Inter",
      layout_style: "modern",
      banner_style: "carousel",
      categories_style: "bento",
      announcement: "Chào mừng đến với Yuu Shop! Ship hàng quốc tế.",
      footer_text: "© 2026 Yuu Shop",
      logo_url: "",
      is_active: 1
    });
  }
};

const loadLocalDb = () => {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf-8');
      localDb = { ...localDb, ...JSON.parse(data) };
    }
  } catch (e) {
    console.warn("Failed to load local DB:", e);
  }
  ensureDefaults();
};

const saveLocalDb = () => {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(localDb, null, 2), 'utf-8');
  } catch (e) {
    console.warn("Failed to save local DB:", e);
  }
};

loadLocalDb();

const evaluateLocalQuery = (sql: string, params: any[] = []): any => {
  const norm = sql.trim().replace(/\s+/g, ' ');
  const lower = norm.toLowerCase();
  
  const getNextId = (table: string) => {
    const list = localDb[table] || [];
    if (list.length === 0) return 1;
    const ids = list.map((item: any) => Number(item.id) || 0);
    return Math.max(...ids) + 1;
  };

  let tableName = "";
  
  if (lower.startsWith('select')) {
    const fromIndex = lower.indexOf(' from ');
    if (fromIndex !== -1) {
      const afterFrom = norm.substring(fromIndex + 6).trim();
      const firstToken = afterFrom.split(' ')[0].replace(/['"`]/g, '');
      tableName = firstToken;
    }
  } else if (lower.startsWith('insert into')) {
    const afterInsert = norm.substring(12).trim();
    tableName = afterInsert.split(' ')[0].split('(')[0].replace(/['"`]/g, '').trim();
  } else if (lower.startsWith('update')) {
    const afterUpdate = norm.substring(7).trim();
    tableName = afterUpdate.split(' ')[0].replace(/['"`]/g, '').trim();
  } else if (lower.startsWith('delete from')) {
    const afterDelete = norm.substring(11).trim();
    tableName = afterDelete.split(' ')[0].replace(/['"`]/g, '').trim();
  }

  if (tableName) {
    tableName = tableName.toLowerCase();
    if (tableName === 'c' && lower.includes('from customers c')) {
      tableName = 'customers';
    } else if (tableName === 'p' && lower.includes('from products p')) {
      tableName = 'products';
    }
  }

  if (tableName && !localDb[tableName]) {
    localDb[tableName] = [];
  }

  const tableList = localDb[tableName] || [];

  if (lower.startsWith('select')) {
    let result = [...tableList];

    if (lower.includes('where')) {
      if (lower.includes('email = ?')) {
        const emailVal = params[0];
        result = result.filter(item => item.email === emailVal);
      }
      else if (lower.includes('is_active = 1')) {
        result = result.filter(item => item.is_active == 1);
      }
      else if (lower.includes('id = ?')) {
        const idVal = Number(params[0]);
        result = result.filter(item => Number(item.id) === idVal);
      }
      else if (lower.includes('is_active = ?')) {
        const activeVal = params[0];
        result = result.filter(item => item.is_active == activeVal);
      }
    }

    if (lower.includes('limit 1')) {
      result = result.slice(0, 1);
    }
    
    return [result, []];
  }

  if (lower.startsWith('insert into')) {
    const colStart = norm.indexOf('(');
    const colEnd = norm.indexOf(')');
    const cols = norm.substring(colStart + 1, colEnd).split(',').map(s => s.trim().replace(/['"`]/g, ''));
    
    const newRecord: any = { id: getNextId(tableName) };
    cols.forEach((col, idx) => {
      newRecord[col] = params[idx];
    });
    newRecord.created_at = new Date();
    
    tableList.push(newRecord);
    saveLocalDb();
    
    return [{ insertId: newRecord.id }, []];
  }

  if (lower.startsWith('update')) {
    let updatedCount = 0;
    
    if (lower.includes('where id = ?')) {
      const idVal = Number(params[params.length - 1]);
      const record = tableList.find(item => Number(item.id) === idVal);
      if (record) {
        const setIndex = lower.indexOf(' set ');
        const whereIndex = lower.indexOf(' where ');
        const setPart = norm.substring(setIndex + 5, whereIndex);
        const setParts = setPart.split(',').map(s => s.trim());
        
        setParts.forEach((part, idx) => {
          const colName = part.split('=')[0].trim().replace(/['"`]/g, '');
          record[colName] = params[idx];
        });
        updatedCount = 1;
        saveLocalDb();
      }
    } else {
      const setIndex = lower.indexOf(' set ');
      const setPart = norm.substring(setIndex + 5);
      const setParts = setPart.split(',').map(s => s.trim());
      tableList.forEach((record: any) => {
        setParts.forEach((part, idx) => {
          const colName = part.split('=')[0].trim().replace(/['"`]/g, '');
          record[colName] = params[idx];
        });
        updatedCount++;
      });
      saveLocalDb();
    }
    
    return [{ affectedRows: updatedCount }, []];
  }

  if (lower.startsWith('delete')) {
    let deletedCount = 0;
    if (lower.includes('where id = ?')) {
      const idVal = Number(params[0]);
      const idx = tableList.findIndex(item => Number(item.id) === idVal);
      if (idx !== -1) {
        tableList.splice(idx, 1);
        deletedCount = 1;
        saveLocalDb();
      }
    } else if (lower.includes('where id in')) {
      const idsToDelete = Array.isArray(params[0]) ? params[0] : [params[0]];
      const processedIds = idsToDelete.map(id => Number(id));
      const filtered = tableList.filter(item => !processedIds.includes(Number(item.id)));
      deletedCount = tableList.length - filtered.length;
      localDb[tableName] = filtered;
      saveLocalDb();
    } else {
      deletedCount = tableList.length;
      localDb[tableName] = [];
      saveLocalDb();
    }
    
    return [{ affectedRows: deletedCount }, []];
  }

  return [[], []];
};

function createResilientPool(config: any) {
  let realPool: any = null;
  if (config.host && config.user && config.database) {
    try {
      realPool = mysql.createPool(config);
    } catch (e: any) {
      console.warn("Failed to create promise MySQL pool:", e.message);
    }
  }

  const resilientQuery = async (sql: string, params: any[] = []): Promise<any> => {
    if (realPool) {
      try {
        return await realPool.query(sql, params);
      } catch (err: any) {
        console.warn(`[DB Pool Fallback] Real query failed: "${sql.substring(0, 100)}..." -> ${err.message}. Switching to local fallback.`);
      }
    }
    return evaluateLocalQuery(sql, params);
  };

  const resilientExecute = async (sql: string, params: any[] = []): Promise<any> => {
    if (realPool) {
      try {
        return await realPool.execute(sql, params);
      } catch (err: any) {
        console.warn(`[DB Pool Fallback] Real execute failed: "${sql.substring(0, 100)}..." -> ${err.message}. Switching to local fallback.`);
      }
    }
    return evaluateLocalQuery(sql, params);
  };

  const resilientGetConnection = async (): Promise<any> => {
    let realConn: any = null;
    if (realPool) {
      try {
        realConn = await realPool.getConnection();
      } catch (err: any) {
        console.warn(`[DB Connection Fallback] Failed to get connection -> ${err.message}. Returning local fallback connection.`);
      }
    }

    return {
      query: async (sql: string, params: any[] = []) => {
        if (realConn) {
          try {
            return await realConn.query(sql, params);
          } catch (err: any) {
            console.warn(`[DB Conn Wrapper] Query failed -> ${err.message}. Using local DB.`);
          }
        }
        return evaluateLocalQuery(sql, params);
      },
      execute: async (sql: string, params: any[] = []) => {
        if (realConn) {
          try {
            return await realConn.execute(sql, params);
          } catch (err: any) {
            console.warn(`[DB Conn Wrapper] Execute failed -> ${err.message}. Using local DB.`);
          }
        }
        return evaluateLocalQuery(sql, params);
      },
      release: () => {
        if (realConn) {
          try {
            realConn.release();
          } catch (e) {
            // ignore
          }
        }
      }
    };
  };

  return {
    query: resilientQuery,
    execute: resilientExecute,
    getConnection: resilientGetConnection,
    end: async () => {
      if (realPool) {
        try {
          await realPool.end();
        } catch (e) {
          // ignore
        }
      }
    }
  } as any;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use((req, res, next) => {
    console.log(`[Request] ${req.method} ${req.url}`);
    next();
  });
  app.use(express.json({ limit: '100mb' }));
  app.use(express.urlencoded({ limit: '100mb', extended: true }));
  
  // Custom middleware for /uploads to handle missing files (Cloud Run ephemeral storage)
  app.get('/uploads/:filename', async (req, res, next) => {
    const filePath = path.join(__dirname, 'uploads', req.params.filename);
    
    if (fs.existsSync(filePath)) {
      return res.sendFile(filePath);
    }

    // If file doesn't exist, try to fetch from originUrl if configured
    try {
      const [rows] = await pool.query("SELECT setting_value FROM settings WHERE setting_key = 'origin_url'");
      const originUrl = (rows as any[])[0]?.setting_value;
      
      if (originUrl) {
        const cleanOriginUrl = originUrl.endsWith('/') ? originUrl.slice(0, -1) : originUrl;
        
        // Prevent self-proxying loop
        const currentHost = req.headers.host;
        if (cleanOriginUrl.includes(currentHost || '')) {
          return next();
        }

        const sourceUrl = `${cleanOriginUrl}/uploads/${req.params.filename}`;
        
        console.log(`[Proxy] File missing locally: ${req.params.filename}. Fetching from origin: ${sourceUrl}`);
        const response = await axios.get(sourceUrl, { 
          responseType: 'arraybuffer', 
          timeout: 10000,
          headers: { 'User-Agent': 'AIS-Proxy-Service' }
        });
        
        if (response.status === 200) {
          // Save locally for subsequent requests in this container instance
          fs.writeFileSync(filePath, Buffer.from(response.data));
          console.log(`[Proxy] Successfully cached: ${req.params.filename}`);
          
          res.set('Content-Type', response.headers['content-type'] || 'image/webp');
          return res.send(Buffer.from(response.data));
        }
      } else {
        // Log once that origin_url is missing if a file is missing
        console.warn(`[Proxy] File missing locally: ${req.params.filename}, and 'origin_url' is not configured in settings.`);
      }
    } catch (err: any) {
      // Only log as error if it's not a 404
      if (err.response?.status === 404) {
        console.warn(`[Proxy] File missing on origin: ${req.params.filename}`);
      } else {
        console.warn(`[Proxy] Failed for ${req.params.filename}:`, err.message);
      }
    }
    
    next();
  });

  app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

  // Ensure uploads directory exists
  const uploadsDir = path.join(__dirname, 'uploads');
  const orderUploadsDir = path.join(uploadsDir, 'order');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  if (!fs.existsSync(orderUploadsDir)) {
    fs.mkdirSync(orderUploadsDir, { recursive: true });
  }

  // Utility to generate URL-friendly alias
  const generateAlias = (text: string) => {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Remove accents
      .replace(/[đĐ]/g, 'd')
      .replace(/([^0-9a-z-\s])/g, '') // Remove special chars
      .replace(/(\s+)/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-') // Remove duplicate hyphens
      .replace(/^-+|-+$/g, ''); // Trim hyphens
  };

  // FTP Upload Helper
  const getFTPSettings = async () => {
    let dbSettings: Record<string, string> = {};
    try {
      if (pool) {
        const [rows] = await pool.query("SELECT * FROM system_settings WHERE setting_key LIKE 'FTP_%'");
        (rows as any[]).forEach(row => {
          dbSettings[row.setting_key] = row.setting_value;
        });
      }
    } catch (e) {
      // Table might not exist yet
    }

    const rawHost = dbSettings.FTP_HOST || process.env.FTP_HOST;
    const host = rawHost ? rawHost.replace(/^ftps?:\/\//, '').split('/')[0] : "";
    const user = dbSettings.FTP_USER || process.env.FTP_USER;
    
    let password = dbSettings.FTP_PASS || process.env.FTP_PASS;
    if (password === '********') password = process.env.FTP_PASS || "";

    const secure = (dbSettings.FTP_SECURE || process.env.FTP_SECURE) === 'true';
    const port = parseInt(dbSettings.FTP_PORT || process.env.FTP_PORT || "21");

    const remotePath = dbSettings.FTP_REMOTE_PATH || process.env.FTP_REMOTE_PATH;
    const publicUrl = dbSettings.FTP_PUBLIC_URL || process.env.FTP_PUBLIC_URL;

    return { host, user, password, port, secure, remotePath, publicUrl };
  };

  const navigateToFTPDir = async (client: ftp.Client, remotePath: string) => {
    console.log(`[FTP] Navigating to: ${remotePath}`);
    try {
      // Always start from root
      await client.cd("/");
      
      // Try the full path first
      try {
        await client.ensureDir(remotePath);
        console.log(`[FTP] ensureDir successful for ${remotePath}`);
        return;
      } catch (err) {
        console.log(`[FTP] ensureDir failed for ${remotePath}, trying relative navigation...`);
      }

      // Fallback: navigate part by part, but be smart about public_html
      await client.cd("/");
      const parts = remotePath.split('/').filter(p => p);
      
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        try {
          await client.cd(part);
          console.log(`[FTP] cd to ${part} successful`);
        } catch (cdErr) {
          // If we are at the beginning and cd public_html fails, 
          // maybe we are already in it or it's named differently
          if (i === 0 && (part === 'public_html' || part === 'domains')) {
            console.log(`[FTP] Could not enter ${part} at root, skipping...`);
            continue;
          }

          console.log(`[FTP] Creating directory: ${part}`);
          try {
            await client.send(`MKD ${part}`);
            await client.cd(part);
          } catch (mkdErr) {
            console.error(`[FTP] Failed to create or enter directory ${part}:`, mkdErr.message);
            throw new Error(`Không thể truy cập hoặc tạo thư mục ${part} trên FTP: ${mkdErr.message}`);
          }
        }
      }
    } catch (err) {
      console.error(`[FTP] Navigation error:`, err.message);
      throw err;
    }
  };

  const uploadToFTP = async (buffer: Buffer, fileName: string) => {
    const client = new ftp.Client();
    client.ftp.verbose = true;
    (client.ftp as any).timeout = 60000;
    (client.ftp as any).ipFamily = 4;
    try {
      const { host, user, password, port, secure, remotePath, publicUrl } = await getFTPSettings();

      if (!host || !user || !password) {
        throw new Error("Cấu hình FTP bị thiếu. Vui lòng kiểm tra lại trong phần Cài đặt.");
      }

      await client.access({ host, user, password, port, secure, secureOptions: { rejectUnauthorized: false } });
      console.log(`[FTP] Connected to FTP host: ${host}:${port}, dir: ${remotePath}`);
      await navigateToFTPDir(client, remotePath);
      
      console.log(`[FTP] Uploading file: ${fileName} (${buffer.length} bytes)`);
      const stream = Readable.from(buffer);
      await client.uploadFrom(stream, fileName);
      console.log(`[FTP] Upload successful: ${fileName}`);
      
      const cleanPublicUrl = publicUrl.endsWith('/') ? publicUrl : publicUrl + '/';
      return `${cleanPublicUrl}${fileName}`;
    } finally {
      client.close();
    }
  };

  const deleteFromFTP = async (fileName: string) => {
    const client = new ftp.Client();
    client.ftp.verbose = true;
    (client.ftp as any).timeout = 60000;
    (client.ftp as any).ipFamily = 4;
    try {
      const { host, user, password, port, secure, remotePath } = await getFTPSettings();
      if (!host || !user || !password) return;

      await client.access({ host, user, password, port, secure, secureOptions: { rejectUnauthorized: false } });
      await navigateToFTPDir(client, remotePath);
      await client.remove(fileName);
    } catch (err) {
      console.warn(`[FTP] Delete failed for ${fileName}:`, err.message);
    } finally {
      client.close();
    }
  };

  // Multer configuration
  const storage = multer.memoryStorage();
  const upload = multer({ 
    storage: storage,
    limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
  });

  // RBAC Middleware
  const checkRole = (roles: string[]) => {
    return (req: express.Request, res: express.Response, next: express.NextFunction) => {
      const userRole = req.headers['x-user-role'] as string;
      if (!userRole || !roles.includes(userRole)) {
        return res.status(403).json({ error: "Permission denied" });
      }
      next();
    };
  };

  // Database connection
  let dbConfig = {
    host: process.env.MYSQL_HOST || process.env.DB_HOST,
    port: parseInt(process.env.MYSQL_PORT || process.env.DB_PORT || "3306"),
    user: process.env.MYSQL_USER || process.env.DB_USER,
    password: process.env.MYSQL_PASSWORD || process.env.DB_PASS,
    database: process.env.MYSQL_DATABASE || process.env.DB_NAME,
    connectTimeout: 60000, // 60s timeout
    waitForConnections: true,
    connectionLimit: 20,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000
  };

  let pool: mysql.Pool = createResilientPool(dbConfig);

  async function initDatabase() {
    if (!dbConfig.host || !dbConfig.user || !dbConfig.database) {
      return;
    }
    try {
      console.log("Attempting to connect to MySQL database...");
      const connection = await pool.getConnection();
      console.log("Connected to MySQL database successfully");
      
      // Update mydomain.com to yuushopvn.com in system_settings if it exists
      try {
        await connection.query(`
          UPDATE system_settings 
          SET setting_value = REPLACE(setting_value, 'mydomain.com', 'yuushopvn.com')
          WHERE setting_key = 'FTP_PUBLIC_URL' AND setting_value LIKE '%mydomain.com%'
        `);
      } catch (err) {
        console.log("Migration for FTP_PUBLIC_URL failed (table might not exist yet), proceeding...");
      }

      // Initialize tables if they don't exist
      // Migration: Ensure 'password' column exists in 'users' table
      try {
        const [columns] = await connection.query("SHOW COLUMNS FROM users LIKE 'password'");
        if ((columns as any[]).length === 0) {
          console.log("Adding 'password' column to 'users' table...");
          await connection.query("ALTER TABLE users ADD COLUMN password VARCHAR(255) NOT NULL DEFAULT 'admin123'");
        }
      } catch (err) {
        console.log("Migration check failed (table might not exist yet), proceeding with CREATE TABLE...");
      }

      await connection.query(`
        CREATE TABLE IF NOT EXISTS users (
          id INT AUTO_INCREMENT PRIMARY KEY,
          username VARCHAR(255) NOT NULL,
          email VARCHAR(255) NOT NULL UNIQUE,
          password VARCHAR(255) NOT NULL,
          role ENUM('admin', 'editor', 'user') DEFAULT 'user',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      
      // Seed default admin if not exists
      const [specificAdmin] = await connection.query("SELECT * FROM users WHERE email = ?", ['admin@yuushop.vn']);
      const hashedPassword = await bcrypt.hash('admin123', 10);
      if ((specificAdmin as any[]).length === 0) {
        await connection.query(
          "INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)",
          ['admin', 'admin@yuushop.vn', hashedPassword, 'admin']
        );
        console.log("Admin account created (hashed)");
      } else {
        // Ensure password is set for the existing admin@yuushop.vn
        await connection.query(
          "UPDATE users SET password = ?, role = 'admin' WHERE email = ?",
          [hashedPassword, 'admin@yuushop.vn']
        );
        console.log("Admin password updated (hashed)");
      }

      await connection.query(`
        CREATE TABLE IF NOT EXISTS product_categories (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          description LONGTEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      await connection.query(`
        CREATE TABLE IF NOT EXISTS brands (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          description LONGTEXT,
          logo_url TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Add category_id to products if it doesn't exist
      try {
        const [columns] = await connection.query("SHOW COLUMNS FROM products LIKE 'category_id'");
        if ((columns as any[]).length === 0) {
          console.log("Adding 'category_id' column to 'products' table...");
          await connection.query("ALTER TABLE products ADD COLUMN category_id INT, ADD FOREIGN KEY (category_id) REFERENCES product_categories(id) ON DELETE SET NULL");
        }
      } catch (err) {
        console.log("Migration for products.category_id failed:", err);
      }

      // Add brand_id to products if it doesn't exist
      try {
        const [columns] = await connection.query("SHOW COLUMNS FROM products LIKE 'brand_id'");
        if ((columns as any[]).length === 0) {
          console.log("Adding 'brand_id' column to 'products' table...");
          await connection.query("ALTER TABLE products ADD COLUMN brand_id INT, ADD FOREIGN KEY (brand_id) REFERENCES brands(id) ON DELETE SET NULL");
        }
      } catch (err) {
        console.log("Migration for products.brand_id failed:", err);
      }

      await connection.query(`
        CREATE TABLE IF NOT EXISTS product_videos (
          id INT AUTO_INCREMENT PRIMARY KEY,
          product_id INT,
          video_url LONGTEXT NOT NULL,
          video_code VARCHAR(255),
          file_size VARCHAR(50),
          resolution VARCHAR(50),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
        )
      `);

      // Upgrade description and images columns to LONGTEXT to prevent data truncation at 64KB
      try {
        await connection.query("ALTER TABLE products MODIFY description LONGTEXT");
        await connection.query("ALTER TABLE products MODIFY images LONGTEXT");
        await connection.query("ALTER TABLE product_categories MODIFY description LONGTEXT");
        await connection.query("ALTER TABLE customers MODIFY address LONGTEXT");
        await connection.query("ALTER TABLE orders MODIFY order_link LONGTEXT");
        await connection.query("ALTER TABLE posts MODIFY content LONGTEXT");
        await connection.query("ALTER TABLE warehouses MODIFY address LONGTEXT");
        await connection.query("ALTER TABLE inventory_logs MODIFY note LONGTEXT");
        await connection.query("ALTER TABLE fb_accounts MODIFY access_token LONGTEXT");
        await connection.query("ALTER TABLE fb_pages MODIFY access_token LONGTEXT");
        await connection.query("ALTER TABLE system_settings MODIFY setting_value LONGTEXT");
        await connection.query("ALTER TABLE media MODIFY url LONGTEXT");
      } catch (err) {
        console.log("Migration for LONGTEXT columns failed:", err);
      }

      // Add is_active column to products table if it doesn't exist
      try {
        await connection.query("ALTER TABLE products ADD COLUMN is_active TINYINT(1) DEFAULT 1");
      } catch (err) {
        // Column might already exist
      }

      // Add product_code column to products table if it doesn't exist
      try {
        const [columns] = await connection.query("SHOW COLUMNS FROM products LIKE 'product_code'");
        if ((columns as any[]).length === 0) {
          console.log("Adding 'product_code' column to 'products' table...");
          await connection.query("ALTER TABLE products ADD COLUMN product_code VARCHAR(50) UNIQUE");
        } else {
          // Ensure it's unique if it already exists
          try {
            await connection.query("ALTER TABLE products ADD UNIQUE (product_code)");
          } catch (e) {
            // Might already be unique
          }
        }
      } catch (err) {
        console.log("Migration for products.product_code failed:", err);
      }

      // Add brand_code column to brands table if it doesn't exist
      try {
        const [columns] = await connection.query("SHOW COLUMNS FROM brands LIKE 'brand_code'");
        if ((columns as any[]).length === 0) {
          console.log("Adding 'brand_code' column to 'brands' table...");
          await connection.query("ALTER TABLE brands ADD COLUMN brand_code VARCHAR(50) UNIQUE AFTER id");
        }
      } catch (err) {
        console.log("Migration for brands.brand_code failed:", err);
      }

      // Add thumbnail column to posts table
      try {
        const [columns] = await connection.query("SHOW COLUMNS FROM posts LIKE 'thumbnail'");
        if ((columns as any[]).length === 0) {
          console.log("Adding 'thumbnail' column to 'posts' table...");
          await connection.query("ALTER TABLE posts ADD COLUMN thumbnail TEXT AFTER content");
        }
      } catch (err) {
        console.log("Migration for posts.thumbnail failed:", err);
      }

      // Add post_categories table and posts.category_id support for existing databases
      try {
        await connection.query(`
          CREATE TABLE IF NOT EXISTS post_categories (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            alias VARCHAR(255) UNIQUE NOT NULL,
            description TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          )
        `);
        
        const [parentCol] = await connection.query("SHOW COLUMNS FROM post_categories LIKE 'parent_id'");
        if ((parentCol as any[]).length === 0) {
          console.log("Adding 'parent_id' column to 'post_categories' table...");
          await connection.query("ALTER TABLE post_categories ADD COLUMN parent_id INT DEFAULT NULL AFTER id");
          await connection.query("ALTER TABLE post_categories ADD FOREIGN KEY (parent_id) REFERENCES post_categories(id) ON DELETE SET NULL");
        }
        
        const [columns] = await connection.query("SHOW COLUMNS FROM posts LIKE 'category_id'");
        if ((columns as any[]).length === 0) {
          console.log("Adding 'category_id' column to 'posts' table...");
          await connection.query("ALTER TABLE posts ADD COLUMN category_id INT AFTER id");
          await connection.query("ALTER TABLE posts ADD FOREIGN KEY (category_id) REFERENCES post_categories(id) ON DELETE SET NULL");
        }
      } catch (err) {
        console.log("Migration for post_categories table and relationship failed:", err);
      }

      // Add alias column to relevant tables
      const tablesToUpdate = ['products', 'product_categories', 'brands', 'posts'];
      for (const table of tablesToUpdate) {
        try {
          const [columns] = await connection.query(`SHOW COLUMNS FROM ${table} LIKE 'alias'`);
          if ((columns as any[]).length === 0) {
            console.log(`Adding 'alias' column to '${table}' table...`);
            await connection.query(`ALTER TABLE ${table} ADD COLUMN alias VARCHAR(255) UNIQUE`);
            
            // Populate initial aliases
            const [rows] = await connection.query(`SELECT id, ${table === 'posts' ? 'title' : 'name'} as text_field FROM ${table}`);
            for (const row of rows as any[]) {
              const alias = `${generateAlias(row.text_field)}-${row.id}`;
              await connection.query(`UPDATE ${table} SET alias = ? WHERE id = ?`, [alias, row.id]);
            }
          }
        } catch (err) {
          console.log(`Migration for ${table}.alias failed:`, err);
        }
      }

      // Add cost_price column to products table
      try {
        const [columns] = await connection.query("SHOW COLUMNS FROM products LIKE 'cost_price'");
        if ((columns as any[]).length === 0) {
          console.log("Adding 'cost_price' column to 'products' table...");
          await connection.query("ALTER TABLE products ADD COLUMN cost_price DECIMAL(15, 2) DEFAULT 0 AFTER price");
        }
      } catch (err) {
        console.log("Migration for products.cost_price failed:", err);
      }

      // Add is_vat column to products table
      try {
        const [columns] = await connection.query("SHOW COLUMNS FROM products LIKE 'is_vat'");
        if ((columns as any[]).length === 0) {
          console.log("Adding 'is_vat' column to 'products' table...");
          await connection.query("ALTER TABLE products ADD COLUMN is_vat TINYINT(1) DEFAULT 0 AFTER is_active");
        }
      } catch (err) {
        console.log("Migration for products.is_vat failed:", err);
      }

      // Add sizes column to products table
      try {
        const [columns] = await connection.query("SHOW COLUMNS FROM products LIKE 'sizes'");
        if ((columns as any[]).length === 0) {
          console.log("Adding 'sizes' column to 'products' table...");
          await connection.query("ALTER TABLE products ADD COLUMN sizes VARCHAR(255) AFTER stock_quantity");
        }
      } catch (err) {
        console.log("Migration for products.sizes failed:", err);
      }

      // Add market_price column to products table
      try {
        const [columns] = await connection.query("SHOW COLUMNS FROM products LIKE 'market_price'");
        if ((columns as any[]).length === 0) {
          console.log("Adding 'market_price' column to 'products' table...");
          await connection.query("ALTER TABLE products ADD COLUMN market_price DECIMAL(15, 2) DEFAULT 0 AFTER cost_price");
        }
      } catch (err) {
        console.log("Migration for products.market_price failed:", err);
      }

      await connection.query(`
        CREATE TABLE IF NOT EXISTS products (
          id INT AUTO_INCREMENT PRIMARY KEY,
          product_code VARCHAR(50),
          name VARCHAR(255) NOT NULL,
          alias VARCHAR(255) UNIQUE,
          description LONGTEXT,
          price DECIMAL(15, 2) NOT NULL DEFAULT 0,
          cost_price DECIMAL(15, 2) DEFAULT 0,
          market_price DECIMAL(15, 2) DEFAULT 0,
          images LONGTEXT,
          category_id INT,
          brand_id INT,
          warehouse_id INT,
          stock_quantity INT NOT NULL DEFAULT 0,
          sizes VARCHAR(255),
          is_active TINYINT(1) DEFAULT 1,
          is_vat TINYINT(1) DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (category_id) REFERENCES product_categories(id) ON DELETE SET NULL,
          FOREIGN KEY (brand_id) REFERENCES brands(id) ON DELETE SET NULL,
          FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE SET NULL
        )
      `);

      // Add warehouse_id column to products table if it doesn't exist
      try {
        const [columns] = await connection.query("SHOW COLUMNS FROM products LIKE 'warehouse_id'");
        if ((columns as any[]).length === 0) {
          console.log("Adding 'warehouse_id' column to 'products' table...");
          await connection.query("ALTER TABLE products ADD COLUMN warehouse_id INT AFTER brand_id");
          await connection.query("ALTER TABLE products ADD FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE SET NULL");
        }
      } catch (err) {
        console.log("Migration for products.warehouse_id failed:", err);
      }

      // Add created_at column to products table if it doesn't exist
      try {
        const [columns] = await connection.query("SHOW COLUMNS FROM products LIKE 'created_at'");
        if ((columns as any[]).length === 0) {
          console.log("Adding 'created_at' column to 'products' table...");
          await connection.query("ALTER TABLE products ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP");
        }
      } catch (err) {
        console.log("Migration for products.created_at failed:", err);
      }

      // Add updated_at column to products table if it doesn't exist
      try {
        const [columns] = await connection.query("SHOW COLUMNS FROM products LIKE 'updated_at'");
        if ((columns as any[]).length === 0) {
          console.log("Adding 'updated_at' column to 'products' table...");
          await connection.query("ALTER TABLE products ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP");
        }
      } catch (err) {
        console.log("Migration for products.updated_at failed:", err);
      }

      await connection.query(`
        CREATE TABLE IF NOT EXISTS customer_groups (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          description TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      await connection.query(`
        CREATE TABLE IF NOT EXISTS customers (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          email VARCHAR(255),
          phone VARCHAR(20),
          address TEXT,
          group_id INT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (group_id) REFERENCES customer_groups(id) ON DELETE SET NULL
        )
      `);

      await connection.query(`
        CREATE TABLE IF NOT EXISTS orders (
          id INT AUTO_INCREMENT PRIMARY KEY,
          order_date DATE,
          warehouse VARCHAR(255),
          order_code VARCHAR(255),
          tracking_code VARCHAR(255),
          knn_date DATE,
          kvn_date DATE,
          received_date DATE,
          product_id INT,
          customer_id INT,
          order_link TEXT,
          quantity INT DEFAULT 1,
          unit_price_foreign DECIMAL(15, 2) DEFAULT 0,
          exchange_rate DECIMAL(15, 2) DEFAULT 0,
          purchase_price_vnd DECIMAL(15, 2) DEFAULT 0,
          actual_weight_cost DECIMAL(15, 2) DEFAULT 0,
          selling_price DECIMAL(15, 2) DEFAULT 0,
          customer_weight_cost DECIMAL(15, 2) DEFAULT 0,
          profit DECIMAL(15, 2) DEFAULT 0,
          payment_status VARCHAR(100) DEFAULT 'pending',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
          FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
        )
      `);

      await connection.query(`
        CREATE TABLE IF NOT EXISTS post_categories (
          id INT AUTO_INCREMENT PRIMARY KEY,
          parent_id INT DEFAULT NULL,
          name VARCHAR(255) NOT NULL,
          alias VARCHAR(255) UNIQUE NOT NULL,
          description TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (parent_id) REFERENCES post_categories(id) ON DELETE SET NULL
        )
      `);

      await connection.query(`
        CREATE TABLE IF NOT EXISTS posts (
          id INT AUTO_INCREMENT PRIMARY KEY,
          category_id INT,
          title VARCHAR(255) NOT NULL,
          content LONGTEXT NOT NULL,
          author VARCHAR(255) DEFAULT 'Admin',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (category_id) REFERENCES post_categories(id) ON DELETE SET NULL
        )
      `);

      await connection.query(`
        CREATE TABLE IF NOT EXISTS warehouses (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          address TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      await connection.query(`
        CREATE TABLE IF NOT EXISTS inventory_logs (
          id INT AUTO_INCREMENT PRIMARY KEY,
          product_id INT NOT NULL,
          type ENUM('in', 'out') NOT NULL,
          quantity INT NOT NULL,
          note TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
        )
      `);

      await connection.query(`
        CREATE TABLE IF NOT EXISTS customer_orders (
          id INT AUTO_INCREMENT PRIMARY KEY,
          user_id INT,
          customer_name VARCHAR(255) NOT NULL,
          customer_email VARCHAR(255) NOT NULL,
          customer_phone VARCHAR(20) NOT NULL,
          customer_address TEXT NOT NULL,
          total_amount DECIMAL(15, 2) NOT NULL,
          status ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending',
          payment_method VARCHAR(50) DEFAULT 'cod',
          payment_status ENUM('pending', 'paid', 'failed') DEFAULT 'pending',
          is_vat_requested TINYINT(1) DEFAULT 0,
          vat_company_name VARCHAR(255),
          vat_tax_code VARCHAR(50),
          vat_address TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
        )
      `);

      try {
        await connection.query(`ALTER TABLE customer_orders ADD COLUMN is_vat_requested TINYINT(1) DEFAULT 0 AFTER payment_status`);
        await connection.query(`ALTER TABLE customer_orders ADD COLUMN vat_company_name VARCHAR(255) AFTER is_vat_requested`);
        await connection.query(`ALTER TABLE customer_orders ADD COLUMN vat_tax_code VARCHAR(50) AFTER vat_company_name`);
        await connection.query(`ALTER TABLE customer_orders ADD COLUMN vat_address TEXT AFTER vat_tax_code`);
      } catch (err) {
        // Ignore if columns already exist
      }

      await connection.query(`
        CREATE TABLE IF NOT EXISTS customer_order_items (
          id INT AUTO_INCREMENT PRIMARY KEY,
          order_id INT NOT NULL,
          product_id INT NOT NULL,
          quantity INT NOT NULL,
          price DECIMAL(15, 2) NOT NULL,
          FOREIGN KEY (order_id) REFERENCES customer_orders(id) ON DELETE CASCADE,
          FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
        )
      `);

      await connection.query(`
        CREATE TABLE IF NOT EXISTS fb_pages (
          id INT AUTO_INCREMENT PRIMARY KEY,
          account_id INT NOT NULL,
          page_id VARCHAR(255) NOT NULL,
          name VARCHAR(255),
          access_token TEXT NOT NULL,
          category VARCHAR(255),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (account_id) REFERENCES fb_accounts(id)
        )
      `);

      await connection.query(`
        CREATE TABLE IF NOT EXISTS system_settings (
          setting_key VARCHAR(255) PRIMARY KEY,
          setting_value TEXT NOT NULL
        )
      `);

      await connection.query(`
        CREATE TABLE IF NOT EXISTS settings (
          id INT AUTO_INCREMENT PRIMARY KEY,
          setting_key VARCHAR(255) UNIQUE NOT NULL,
          setting_value TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      await connection.query(`
        CREATE TABLE IF NOT EXISTS media (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          url TEXT NOT NULL,
          type ENUM('image', 'video') NOT NULL,
          size INT NOT NULL,
          original_name VARCHAR(255),
          source_url TEXT,
          hash VARCHAR(64),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      try {
        await connection.query("ALTER TABLE media ADD COLUMN source_url TEXT");
      } catch (e) {}

      try {
        await connection.query("ALTER TABLE media ADD COLUMN hash VARCHAR(64)");
      } catch (e) {}

      await connection.query(`
        CREATE TABLE IF NOT EXISTS gsheet_sync_configs (
          id INT AUTO_INCREMENT PRIMARY KEY,
          url TEXT NOT NULL,
          sheet_name VARCHAR(255),
          mapping JSON NOT NULL,
          last_sync TIMESTAMP NULL,
          is_active BOOLEAN DEFAULT 1,
          warehouse_id INT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE SET NULL
        )
      `);

      await connection.query(`
        CREATE TABLE IF NOT EXISTS google_oauth_tokens (
          id INT AUTO_INCREMENT PRIMARY KEY,
          access_token TEXT NOT NULL,
          refresh_token TEXT,
          expires_at BIGINT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
      `);

      // Migration: Add warehouse_id to gsheet_sync_configs if it doesn't exist
      try {
        const [columns] = await connection.query("SHOW COLUMNS FROM gsheet_sync_configs LIKE 'warehouse_id'");
        if ((columns as any[]).length === 0) {
          console.log("Adding 'warehouse_id' column to 'gsheet_sync_configs' table...");
          await connection.query("ALTER TABLE gsheet_sync_configs ADD COLUMN warehouse_id INT, ADD FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE SET NULL");
        }
      } catch (err) {
        console.log("Migration for gsheet_sync_configs.warehouse_id failed:", err);
      }

      // Create static_pages table if not exists (WordPress-like pages)
      try {
        await connection.query(`
          CREATE TABLE IF NOT EXISTS static_pages (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            alias VARCHAR(255) UNIQUE NOT NULL,
            content LONGTEXT NOT NULL,
            thumbnail TEXT DEFAULT NULL,
            author VARCHAR(255) DEFAULT 'Admin',
            status VARCHAR(50) DEFAULT 'publish',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          )
        `);

        // Seed default static pages if empty
        const [existingPages] = await connection.query("SELECT COUNT(*) as count FROM static_pages");
        if ((existingPages as any[])[0].count === 0) {
          console.log("Seeding default static pages...");
          const defaultPages = [
            {
              title: "Giới thiệu",
              alias: "gioi-thieu",
              content: `<h2>Về Chúng Tôi – Yuu Shop</h2><p>Chào mừng quý khách đến với Yuu Shop, đối tác đặt hàng vận chuyển quốc tế uy tín, chuyên nghiệp hàng đầu Việt Nam.</p><p>Chúng tôi tập trung cung cấp giải pháp mua sắm tự động hóa, kết nối nhanh chóng từ các sàn thương mại điện tử lớn của Trung Quốc (Taobao, Tmall, 1688) và quốc tế khác về Việt Nam với mức cước phí thấp nhất và thời gian phục vụ nhanh nhất.</p><h3>Sứ mệnh của chúng tôi</h3><p>Bình dân hóa công nghệ nhập hàng, giúp bất kỳ ai cũng có thể trở thành nhà bán lẻ từ các nguồn hàng dồi dào trên toàn cầu.</p>`,
              author: "CEO Yuu",
              status: "publish"
            },
            {
              title: "Chính sách bảo mật",
              alias: "chinh-sach-bao-mat",
              content: `<h2>Chính Sách Bảo Mật Thông Tin Khách Hàng</h2><p>An toàn thông tin của bạn là ưu tiên số một tại Yuu Shop. Chúng tôi cam kết tuyệt đối bảo mật thông tin cá nhân:</p><ul><li>Thông tin thu thập bao gồm: tên, điện thoại, địa chỉ email, địa chỉ bưu cục.</li><li>Chúng tôi chỉ sử dụng cho mục đích dán nhãn vận chuyển và liên hệ trạng thái đơn hàng.</li><li>Tuyệt đối không bán hay tiết lộ cho bất kỳ đơn vị quảng cáo nào khác.</li></ul>`,
              author: "Admin Team",
              status: "publish"
            },
            {
              title: "Chính sách vận chuyển",
              alias: "chinh-sach-van-chuyen",
              content: `<h2>Chính Sách Vận Chuyển Toàn Quốc</h2><p>Hệ thống hỗ trợ tự động tính khối lượng hàng và đưa ra mức giá tối ưu nhất:</p><ul><li>Hàng không hỏa tốc (2-3 ngày làm việc).</li><li>Đường bộ / Đường biển giá rẻ (12-15 ngày làm việc).</li><li>Cung cấp mã vận động cập nhật thời gian thực trên giao diện App.</li></ul>`,
              author: "Logistics Team",
              status: "publish"
            }
          ];
          for (const p of defaultPages) {
            await connection.query(
              "INSERT INTO static_pages (title, alias, content, author, status) VALUES (?, ?, ?, ?, ?)",
              [p.title, p.alias, p.content, p.author, p.status]
            );
          }
        }
      } catch (err) {
        console.log("Failed to initialize or seed static_pages table:", err);
      }

      // Create website_themes table if not exists
      try {
        await connection.query(`
          CREATE TABLE IF NOT EXISTS website_themes (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            is_active TINYINT(1) DEFAULT 0,
            primary_color VARCHAR(50) DEFAULT '#4f46e5',
            secondary_color VARCHAR(50) DEFAULT '#0f172a',
            background_color VARCHAR(50) DEFAULT '#f8fafc',
            font_sans VARCHAR(100) DEFAULT 'Inter',
            layout_style VARCHAR(50) DEFAULT 'modern',
            banner_style VARCHAR(50) DEFAULT 'carousel',
            categories_style VARCHAR(50) DEFAULT 'bento',
            announcement TEXT,
            footer_text TEXT,
            logo_url TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
          )
        `);

        // Migration queries to add customizable theme options for live builder
        const migrationQueries = [
          "ALTER TABLE website_themes ADD COLUMN IF NOT EXISTS menu_items_json TEXT",
          "ALTER TABLE website_themes ADD COLUMN IF NOT EXISTS banner_image_url TEXT",
          "ALTER TABLE website_themes ADD COLUMN IF NOT EXISTS banner_title TEXT",
          "ALTER TABLE website_themes ADD COLUMN IF NOT EXISTS banner_subtitle TEXT",
          "ALTER TABLE website_themes ADD COLUMN IF NOT EXISTS banner_button_text TEXT",
          "ALTER TABLE website_themes ADD COLUMN IF NOT EXISTS banner_button_link TEXT",
          "ALTER TABLE website_themes ADD COLUMN IF NOT EXISTS custom_css TEXT",
          "ALTER TABLE website_themes ADD COLUMN IF NOT EXISTS header_layout VARCHAR(100) DEFAULT 'default'",
          "ALTER TABLE website_themes ADD COLUMN IF NOT EXISTS footer_layout VARCHAR(100) DEFAULT 'default'",
          "ALTER TABLE website_themes ADD COLUMN IF NOT EXISTS sidebar_layout VARCHAR(100) DEFAULT 'default'",
          "ALTER TABLE website_themes ADD COLUMN IF NOT EXISTS sidebar_widgets_json TEXT",
          "ALTER TABLE website_themes ADD COLUMN IF NOT EXISTS accessibility_options_json TEXT",
          "ALTER TABLE website_themes ADD COLUMN IF NOT EXISTS body_text_color VARCHAR(50) DEFAULT '#334155'",
          "ALTER TABLE website_themes ADD COLUMN IF NOT EXISTS shop_grid_columns INT DEFAULT 4",
          "ALTER TABLE website_themes ADD COLUMN IF NOT EXISTS store_name VARCHAR(255) DEFAULT 'Yuu Shop'",
          "ALTER TABLE website_themes ADD COLUMN IF NOT EXISTS store_description TEXT",
          "ALTER TABLE website_themes ADD COLUMN IF NOT EXISTS footer_socials_json TEXT"
        ];
        for (const query of migrationQueries) {
          try {
            await connection.query(query);
          } catch (e) {
            try {
              const cleanedQuery = query.replace("IF NOT EXISTS ", "");
              await connection.query(cleanedQuery);
            } catch (err) {
              // already exists or unsupported
            }
          }
        }

        // Seed default themes if none exist
        const [existingThemes] = await connection.query("SELECT COUNT(*) as count FROM website_themes");
        if ((existingThemes as any[])[0].count === 0) {
          console.log("Seeding default website themes...");
          const defaultThemes = [
            {
              name: "Giao diện Hải Hải (Hiện Đại)",
              is_active: 1,
              primary_color: "#4f46e5", // Indigo
              secondary_color: "#0f172a", // Dark Slate
              background_color: "#f8fafc", // Cool Grey / Light
              font_sans: "Inter",
              layout_style: "modern",
              banner_style: "carousel",
              categories_style: "bento",
              announcement: "🔥 Đại lễ săn sale: Yuu Shop miễn cước vận chuyển quốc tế cho đơn hàng đầu tiên!",
              footer_text: "© 2026 Yuu Shop - Ship hàng Taobao, Tmall, 1688 đỉnh cao, tự động hóa 100%!",
              logo_url: ""
            },
            {
              name: "Giao diện Cát Ấm (Ấm Áp & Sang Trọng)",
              is_active: 0,
              primary_color: "#b45309", // Warm Amber
              secondary_color: "#1e293b", // Slate Grey
              background_color: "#fffbeb", // Soft Warm Cream
              font_sans: "Inter",
              layout_style: "elegant",
              banner_style: "minimal",
              categories_style: "grid",
              announcement: "✨ Chất lượng tinh hoa - Dịch vụ chu toàn. Yuu Shop đồng hành biên mậu.",
              footer_text: "© 2026 Yuu Shop - Hệ thống ủy thác nhập khẩu hoàng gia.",
              logo_url: ""
            },
            {
              name: "Giao diện Tinh Không (Tối Giản Cosmic)",
              is_active: 0,
              primary_color: "#8b5cf6", // Deep Violet
              secondary_color: "#1e1b4b", // Midnight Indigo
              background_color: "#0b0f19", // Dark Navy Space
              font_sans: "Inter", // Space Grotesk
              layout_style: "cosmic",
              banner_style: "grid",
              categories_style: "bento",
              announcement: "💫 Giới hạn vô tuyến - Khám phá các xu hướng thời trang toàn cầu mới nhất.",
              footer_text: "© 2026 Yuu Shop Cosmic Platform - To the moon and back.",
              logo_url: ""
            },
            {
              name: "Giao diện Hồng Đào (Xuân Thì Cổ Truyển)",
              is_active: 0,
              primary_color: "#be123c", // Traditional Rose Red
              secondary_color: "#4c0519", // Deep Rose Wine
              background_color: "#fff1f2", // Soft Cherry Rose
              font_sans: "Inter",
              layout_style: "traditional",
              banner_style: "carousel",
              categories_style: "grid",
              announcement: "🌸 Đón xuân đắc lộc - Khai xuân rực rỡ cùng vô vàn bao lì xì may mắn!",
              footer_text: "© 2026 Yuu Shop - Đón Xuân Như Ý, Giao Hàng Cát Tường.",
              logo_url: ""
            }
          ];

          for (const t of defaultThemes) {
            await connection.query(`
              INSERT INTO website_themes 
              (name, is_active, primary_color, secondary_color, background_color, font_sans, layout_style, banner_style, categories_style, announcement, footer_text, logo_url) 
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [
              t.name, t.is_active, t.primary_color, t.secondary_color, t.background_color, 
              t.font_sans, t.layout_style, t.banner_style, t.categories_style, t.announcement, t.footer_text, t.logo_url
            ]);
          }
        }
      } catch (err) {
        console.log("Failed to initialize or seed website_themes table:", err);
      }

      connection.release();
      console.log("Database tables initialized");
      
      await pool.query(`
        CREATE TABLE IF NOT EXISTS order_requests (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          description LONGTEXT,
          images LONGTEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
    } catch (err) {
      console.error("Database initialization failed:", err);
      console.log("Server will continue to run, but database features may be unavailable.");
    }
  }

  // Order Requests API
  app.get("/api/order-requests", async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT * FROM order_requests ORDER BY created_at DESC");
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/order-requests", checkRole(['admin']), upload.array('images', 10), async (req, res) => {
    try {
      const { name, description } = req.body;
      const files = req.files as Express.Multer.File[];
      const imageUrls: string[] = [];

      const ftpSettings = await getFTPSettings();
      const useFTP = ftpSettings.host && ftpSettings.user && ftpSettings.password;

      if (files && files.length > 0) {
        for (const file of files) {
          const fileName = `order/${Date.now()}-${file.originalname}`;
          if (useFTP) {
            const url = await uploadToFTP(file.buffer, fileName);
            imageUrls.push(url);
          } else {
            const filePath = path.join(__dirname, 'uploads', fileName);
            fs.writeFileSync(filePath, file.buffer);
            imageUrls.push(`/uploads/${fileName}`);
          }
        }
      }

      const [result] = await pool.query(
        "INSERT INTO order_requests (name, description, images) VALUES (?, ?, ?)",
        [name, description, JSON.stringify(imageUrls)]
      );
      
      res.json({ id: (result as any).insertId, name, description, images: imageUrls });
    } catch (err: any) {
      console.error("Order request failed:", err);
      res.status(500).json({ error: err.message });
    }
  });

  app.delete("/api/order-requests/:id", checkRole(['admin']), async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT images FROM order_requests WHERE id = ?", [req.params.id]);
      const order = (rows as any[])[0];
      
      if (order && order.images) {
        const images = JSON.parse(order.images);
        const ftpSettings = await getFTPSettings();
        const useFTP = ftpSettings.host && ftpSettings.user && ftpSettings.password;

        for (const url of images) {
          if (useFTP) {
            const fileName = url.split('/').pop();
            if (fileName) await deleteFromFTP(`order/${fileName}`);
          } else {
            const fileName = url.split('/uploads/').pop();
            if (fileName) {
              const filePath = path.join(__dirname, 'uploads', fileName);
              if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
            }
          }
        }
      }

      await pool.query("DELETE FROM order_requests WHERE id = ?", [req.params.id]);
      res.json({ message: "Order request deleted" });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Start database initialization in background
  initDatabase();


  // Robust image fetching helper
  const fetchImage = async (url: string, method: 'GET' | 'HEAD' = 'GET') => {
    const targetUrl = new URL(url);
    const isAdidas = targetUrl.hostname.includes('adidas.com');
    
    // Clean Adidas URLs if they have complex transformation parameters that might be stale
    let finalUrl = url;
    if (isAdidas) {
      // Pattern: assets.adidas.com/images/[transformations]/[id]/[name].jpg
      // We try to remove the transformation part if it's there
      const parts = url.split('/images/');
      if (parts.length === 2) {
        const pathParts = parts[1].split('/');
        if (pathParts.length > 2) {
          // Remove the first part (transformations)
          finalUrl = `${targetUrl.origin}/images/${pathParts.slice(1).join('/')}`;
          console.log(`[FetchImage] Cleaned Adidas URL: ${finalUrl}`);
        }
      }
    }

    const getHeaders = (minimal = false) => {
      if (minimal) {
        return {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
        };
      }

      const headers: any = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
        'Accept-Language': 'vi,en-US;q=0.9,en;q=0.8',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
      };

      // Most sites are sensitive to Referer and Origin
      if (isAdidas) {
        headers['Referer'] = 'https://www.adidas.com/';
        headers['Origin'] = 'https://www.adidas.com';
        headers['Sec-Ch-Ua'] = '"Chromium";v="122", "Not(A:Brand";v="24", "Google Chrome";v="122"';
        headers['Sec-Ch-Ua-Mobile'] = '?0';
        headers['Sec-Ch-Ua-Platform'] = '"Windows"';
        headers['Sec-Fetch-Dest'] = 'image';
        headers['Sec-Fetch-Mode'] = 'no-cors';
        headers['Sec-Fetch-Site'] = 'cross-site';
      } else {
        // For other sites, use a more generic approach or skip Sec- headers which can be flagged
        headers['Referer'] = targetUrl.origin + '/';
      }

      return headers;
    };

    const makeRequest = async (currentUrl: string, useMinimalHeaders = false, retryCount = 0) => {
      const config: any = {
        method: method,
        url: currentUrl,
        headers: getHeaders(useMinimalHeaders),
        timeout: method === 'HEAD' ? 8000 : 20000,
        maxRedirects: 5,
        validateStatus: (status: number) => status >= 200 && status < 300,
      };

      if (method === 'GET') {
        config.responseType = 'arraybuffer';
      }

      try {
        return await axios(config);
      } catch (err: any) {
        // Retry for DNS or network errors (up to 2 times)
        if (retryCount < 2 && (err.code === 'ENOTFOUND' || err.code === 'ETIMEDOUT' || err.code === 'ECONNRESET')) {
          console.log(`[FetchImage] Retrying ${currentUrl} due to ${err.code} (attempt ${retryCount + 1})`);
          await new Promise(resolve => setTimeout(resolve, 1000 * (retryCount + 1)));
          return await makeRequest(currentUrl, useMinimalHeaders, retryCount + 1);
        }
        throw err;
      }
    };

    try {
      return await makeRequest(finalUrl);
    } catch (err: any) {
      // If 404 and we cleaned the URL, try the original one
      if (err.response?.status === 404 && finalUrl !== url) {
        console.log(`404 for cleaned URL ${finalUrl}, retrying with original ${url}...`);
        try {
          return await makeRequest(url);
        } catch (retryErr) {
          throw retryErr;
        }
      }

      // If 403 Forbidden, retry with minimal headers
      if (err.response?.status === 403) {
        console.log(`403 Forbidden for ${url}, retrying with minimal headers...`);
        try {
          return await makeRequest(finalUrl, true);
        } catch (retryErr) {
          throw retryErr;
        }
      }

      // If it's a 404 for an Adidas URL with transformations, try a "clean" version
      if (isAdidas && err.response?.status === 404 && url.includes('/images/')) {
        const parts = url.split('/images/');
        if (parts.length === 2) {
          const pathParts = parts[1].split('/');
          if (pathParts.length > 1 && pathParts[0].includes(',')) {
            // Remove the transformation part (the one with commas like h_840,f_auto...)
            const cleanUrl = `${parts[0]}/images/${pathParts.slice(1).join('/')}`;
            console.log(`Retrying Adidas URL without transformations: ${cleanUrl}`);
            return await makeRequest(cleanUrl);
          }
        }
      }

      // If HEAD fails, try GET as some servers (like Adidas) block HEAD
      if (method === 'HEAD' && (err.response?.status === 405 || err.response?.status === 403)) {
        console.log(`HEAD failed for ${url}, retrying with GET`);
        const getMethodRequest = async () => {
          const config: any = {
            method: 'GET',
            url: finalUrl,
            headers: getHeaders(),
            timeout: 20000,
            responseType: 'arraybuffer',
            maxRedirects: 5,
            validateStatus: (status: number) => status >= 200 && status < 300,
          };
          return await axios(config);
        };
        return await getMethodRequest();
      }

      throw err;
    }
  };

  // API Routes
  
  // System Settings
  app.get("/api/settings/ftp", checkRole(['admin']), async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT * FROM system_settings WHERE setting_key LIKE 'FTP_%'");
      const settings: any = {};
      (rows as any[]).forEach(row => {
        settings[row.setting_key] = row.setting_value;
      });
      
      // Fallback to env if not in DB
      const keys = ['FTP_HOST', 'FTP_USER', 'FTP_PASS', 'FTP_PORT', 'FTP_SECURE', 'FTP_REMOTE_PATH', 'FTP_PUBLIC_URL'];
      keys.forEach(key => {
        if (!settings[key] && process.env[key]) {
          settings[key] = process.env[key];
        }
      });

      res.json(settings);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch FTP settings" });
    }
  });

  app.post("/api/settings/ftp", checkRole(['admin']), async (req, res) => {
    const settings = req.body;
    try {
      for (const [key, value] of Object.entries(settings)) {
        if (key.startsWith('FTP_') && value !== '********') {
          await pool.query("INSERT INTO system_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?", [key, value, value]);
        }
      }
      res.json({ message: "FTP settings updated successfully" });
    } catch (err) {
      res.status(500).json({ error: "Failed to update FTP settings" });
    }
  });

  app.post("/api/settings/ftp/migrate", checkRole(['admin']), async (req, res) => {
    const { oldDomain, newDomain } = req.body;
    if (!oldDomain || !newDomain) {
      return res.status(400).json({ error: "Missing oldDomain or newDomain" });
    }

    try {
      // Update media table
      await pool.query(
        "UPDATE media SET url = REPLACE(url, ?, ?)",
        [oldDomain, newDomain]
      );

      // Update products table (images column is JSON string)
      await pool.query(
        "UPDATE products SET images = REPLACE(images, ?, ?)",
        [oldDomain, newDomain]
      );

      res.json({ message: `Migrated URLs from ${oldDomain} to ${newDomain}` });
    } catch (err) {
      console.error("Migration Error:", err);
      res.status(500).json({ error: "Failed to migrate URLs" });
    }
  });

  app.post("/api/settings/ftp/test", checkRole(['admin']), async (req, res) => {
    const { FTP_HOST, FTP_USER, FTP_PASS, FTP_PORT, FTP_SECURE, FTP_REMOTE_PATH } = req.body;
    const client = new ftp.Client();
    client.ftp.verbose = true;
    (client.ftp as any).timeout = 60000; // 60 seconds timeout
    (client.ftp as any).ipFamily = 4; // Force IPv4
    try {
      // Use provided values or fallback to current DB/Env
      const [rows] = await pool.query("SELECT * FROM system_settings WHERE setting_key LIKE 'FTP_%'");
      const dbSettings: any = {};
      (rows as any[]).forEach(row => {
        dbSettings[row.setting_key] = row.setting_value;
      });

      const rawHost = FTP_HOST || dbSettings.FTP_HOST || process.env.FTP_HOST || "";
      const host = rawHost.replace(/^ftps?:\/\//, '').split('/')[0];
      const user = FTP_USER || dbSettings.FTP_USER || process.env.FTP_USER;
      const pass = (FTP_PASS && FTP_PASS !== '********') ? FTP_PASS : (dbSettings.FTP_PASS || process.env.FTP_PASS);
      const port = 21; // Enforce port 21 for FTP test
      const rawPort = parseInt(FTP_PORT || dbSettings.FTP_PORT || process.env.FTP_PORT || "");
      if (rawPort && rawPort !== 21) {
        console.warn(`[FTP Test] Forcing port 21 instead of ${rawPort}`);
      }
      const secure = false; // Force false for FTP test as requested
      const remotePath = FTP_REMOTE_PATH || dbSettings.FTP_REMOTE_PATH || process.env.FTP_REMOTE_PATH || "domains/yuushopvn.com/public_html/images/products";

      if (!host || !user || !pass) {
        return res.status(400).json({ error: "Missing FTP credentials for test" });
      }

      console.log(`Testing FTP connection to ${host}:${port} (secure: ${secure})`);
      if (rawHost.includes('://')) {
        console.warn(`FTP Host contains protocol prefix: ${rawHost}. Sanitized to: ${host}`);
      }

      await client.access({
        host,
        user,
        password: pass,
        port,
        secure,
        secureOptions: {
          rejectUnauthorized: false // Often needed for shared hosting
        }
      });

      try {
        await client.ensureDir(remotePath);
      } catch (dirErr) {
        console.warn(`[FTP Test] ensureDir failed for ${remotePath}:`, dirErr.message);
        const currentDir = await client.pwd();
        const rootList = await client.list();
        return res.status(400).json({ 
          error: `Không thể truy cập thư mục: ${remotePath}. Lỗi: ${dirErr.message}`,
          currentDir,
          availableFiles: rootList.map(f => f.name).slice(0, 10),
          suggestion: "Thử kiểm tra lại REMOTE PATH. Có thể bạn cần bắt đầu bằng /public_html/ hoặc /domains/yuushopvn.com/public_html/"
        });
      }
      
      const list = await client.list();
      
      res.json({ 
        message: "FTP connection successful!", 
        filesCount: list.length,
        remotePath: remotePath
      });
    } catch (err) {
      console.error("FTP Test Error:", err);
      res.status(500).json({ error: "FTP connection failed: " + (err instanceof Error ? err.message : String(err)) });
    } finally {
      client.close();
    }
  });

  app.get("/api/settings/facebook", async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT * FROM system_settings WHERE setting_key IN ('FB_APP_ID', 'FB_APP_SECRET')");
      const settings: any = {};
      (rows as any[]).forEach(row => {
        settings[row.setting_key] = row.setting_key === 'FB_APP_SECRET' ? '********' : row.setting_value;
      });
      res.json(settings);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch settings" });
    }
  });

  app.post("/api/settings/facebook", async (req, res) => {
    const { appId, appSecret } = req.body;
    try {
      if (appId) {
        await pool.query("INSERT INTO system_settings (setting_key, setting_value) VALUES ('FB_APP_ID', ?) ON DUPLICATE KEY UPDATE setting_value = ?", [appId, appId]);
      }
      if (appSecret && appSecret !== '********') {
        await pool.query("INSERT INTO system_settings (setting_key, setting_value) VALUES ('FB_APP_SECRET', ?) ON DUPLICATE KEY UPDATE setting_value = ?", [appSecret, appSecret]);
      }
      res.json({ message: "Settings updated successfully" });
    } catch (err) {
      res.status(500).json({ error: "Failed to update settings" });
    }
  });

  // Facebook OAuth & API
  app.get("/api/auth/facebook/url", async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT * FROM system_settings WHERE setting_key = 'FB_APP_ID'");
      const appId = (rows as any[])[0]?.setting_value || process.env.FB_APP_ID;

      if (!appId || appId === "YOUR_FB_APP_ID") {
        return res.status(400).json({ 
          error: "Chưa cấu hình Facebook App ID. Vui lòng nhập thông tin trong phần Cấu hình Facebook." 
        });
      }
      const redirectUri = `${process.env.APP_URL || "https://yuushopvn.com"}/auth/facebook/callback`;
      const scope = "pages_show_list,pages_messaging,pages_read_engagement,pages_manage_metadata,public_profile,email";
      
      const url = `https://www.facebook.com/v18.0/dialog/oauth?client_id=${appId}&redirect_uri=${redirectUri}&scope=${scope}&response_type=code`;
      res.json({ url });
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  });

  app.get("/auth/facebook/callback", async (req, res) => {
    const { code } = req.query;
    
    try {
      const [rows] = await pool.query("SELECT * FROM system_settings WHERE setting_key IN ('FB_APP_ID', 'FB_APP_SECRET')");
      const settings: any = {};
      (rows as any[]).forEach(row => settings[row.setting_key] = row.setting_value);
      
      const appId = settings.FB_APP_ID || process.env.FB_APP_ID;
      const appSecret = settings.FB_APP_SECRET || process.env.FB_APP_SECRET;
      
      if (!appId || !appSecret) {
        return res.status(400).send("Thiếu cấu hình FB_APP_ID hoặc FB_APP_SECRET.");
      }
      const redirectUri = `${process.env.APP_URL || "https://yuushopvn.com"}/auth/facebook/callback`;

      // 1. Exchange code for user access token
      const tokenRes = await axios.get(`https://graph.facebook.com/v18.0/oauth/access_token`, {
        params: {
          client_id: appId,
          client_secret: appSecret,
          redirect_uri: redirectUri,
          code
        }
      });
      const userAccessToken = tokenRes.data.access_token;

      // 2. Get user info
      const userRes = await axios.get(`https://graph.facebook.com/me`, {
        params: { access_token: userAccessToken, fields: "id,name" }
      });
      const fbUser = userRes.data;

      // 3. Save account (Assume user_id = 1 for demo, in real app get from session)
      const [result] = await pool.query(
        "INSERT INTO fb_accounts (user_id, fb_user_id, name, access_token) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE access_token = ?",
        [1, fbUser.id, fbUser.name, userAccessToken, userAccessToken]
      );
      const accountId = (result as any).insertId || (await pool.query("SELECT id FROM fb_accounts WHERE fb_user_id = ?", [fbUser.id]) as any)[0][0].id;

      // 4. Get pages
      const pagesRes = await axios.get(`https://graph.facebook.com/me/accounts`, {
        params: { access_token: userAccessToken }
      });
      const pages = pagesRes.data.data;

      for (const page of pages) {
        await pool.query(
          "INSERT INTO fb_pages (account_id, page_id, name, access_token, category) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE access_token = ?",
          [accountId, page.id, page.name, page.access_token, page.category, page.access_token]
        );
      }

      res.send(`
        <html>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS' }, '*');
                window.close();
              } else {
                window.location.href = '/admin/facebook';
              }
            </script>
            <p>Kết nối Facebook thành công! Cửa sổ này sẽ tự đóng.</p>
          </body>
        </html>
      `);
    } catch (err) {
      console.error("FB Callback Error:", err);
      res.status(500).send("Lỗi kết nối Facebook");
    }
  });

  app.get("/api/facebook/pages", async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT * FROM fb_pages");
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch FB pages" });
    }
  });

  app.get("/api/facebook/conversations/:pageId", async (req, res) => {
    const { pageId } = req.params;
    try {
      const [pages] = await pool.query("SELECT access_token FROM fb_pages WHERE page_id = ?", [pageId]);
      const pageAccessToken = (pages as any[])[0]?.access_token;
      
      if (!pageAccessToken) return res.status(404).json({ error: "Page not found" });

      const convRes = await axios.get(`https://graph.facebook.com/v18.0/${pageId}/conversations`, {
        params: { 
          access_token: pageAccessToken,
          fields: "id,participants,updated_time,unread_count,messages.limit(1){message,created_time}"
        }
      });
      res.json(convRes.data.data);
    } catch (err) {
      console.error("FB Conversations Error:", err);
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  app.get("/api/facebook/messages/:conversationId", async (req, res) => {
    const { conversationId } = req.params;
    const { pageId } = req.query;
    try {
      const [pages] = await pool.query("SELECT access_token FROM fb_pages WHERE page_id = ?", [pageId]);
      const pageAccessToken = (pages as any[])[0]?.access_token;

      const msgRes = await axios.get(`https://graph.facebook.com/v18.0/${conversationId}/messages`, {
        params: { 
          access_token: pageAccessToken,
          fields: "id,message,from,created_time,attachments{type,payload}"
        }
      });
      res.json(msgRes.data.data.reverse());
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  app.post("/api/facebook/send", async (req, res) => {
    const { pageId, recipientId, message } = req.body;
    try {
      const [pages] = await pool.query("SELECT access_token FROM fb_pages WHERE page_id = ?", [pageId]);
      const pageAccessToken = (pages as any[])[0]?.access_token;

      const sendRes = await axios.post(`https://graph.facebook.com/v18.0/me/messages`, {
        recipient: { id: recipientId },
        message: { text: message }
      }, {
        params: { access_token: pageAccessToken }
      });
      res.json(sendRes.data);
    } catch (err) {
      res.status(500).json({ error: "Failed to send message" });
    }
  });
  
  app.get("/api/settings/:key", async (req, res) => {
    const { key } = req.params;
    try {
      const [rows] = await pool.query("SELECT setting_value FROM settings WHERE setting_key = ?", [key]);
      res.json({ value: (rows as any[])[0]?.setting_value || null });
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch setting" });
    }
  });

  app.post("/api/settings/:key", checkRole(['admin']), async (req, res) => {
    const { key } = req.params;
    const { value } = req.body;
    try {
      await pool.query(
        "INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?",
        [key, value, value]
      );
      res.json({ message: "Setting updated successfully" });
    } catch (err) {
      res.status(500).json({ error: "Failed to update setting" });
    }
  });

  // --- Media API ---
  // Product Videos
  app.get("/api/product-videos", checkRole(['admin', 'editor']), async (req, res) => {
    try {
      const [rows] = await pool.query(`
        SELECT pv.*, p.name as product_name 
        FROM product_videos pv 
        LEFT JOIN products p ON pv.product_id = p.id 
        ORDER BY pv.created_at DESC
      `);
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/product-videos", checkRole(['admin', 'editor']), async (req, res) => {
    const { product_id, video_url, video_code, file_size, resolution } = req.body;
    try {
      const [result] = await pool.query(
        "INSERT INTO product_videos (product_id, video_url, video_code, file_size, resolution) VALUES (?, ?, ?, ?, ?)",
        [product_id, video_url, video_code, file_size, resolution]
      );
      res.json({ id: (result as any).insertId });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete("/api/product-videos/:id", checkRole(['admin', 'editor']), async (req, res) => {
    try {
      await pool.query("DELETE FROM product_videos WHERE id = ?", [req.params.id]);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/media", checkRole(['admin', 'editor']), async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT * FROM media ORDER BY created_at DESC");
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch media" });
    }
  });

  app.post("/api/media/upload", checkRole(['admin', 'editor']), (req, res, next) => {
    console.log(`[Upload] Request started: ${req.method} ${req.url}, type: ${req.headers['content-type']}`);
    upload.array('files')(req, res, (err) => {
      if (err) {
        console.error("[Upload] Multer error:", err);
        return res.status(400).json({ error: "Lỗi tải tệp lên: " + err.message });
      }
      next();
    });
  }, async (req: any, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        console.warn("[Upload] No files uploaded in request");
        return res.status(400).json({ error: "Không có tệp nào được tải lên" });
      }

      console.log(`[Upload] Processing ${req.files.length} files`);
      const results = [];
      for (const file of req.files) {
        const { originalname, buffer, mimetype, size } = file;
        const isImage = mimetype.startsWith('image/');
        const isVideo = mimetype.startsWith('video/');

        if (!isImage && !isVideo) {
          console.warn(`[Upload] Unsupported type: ${mimetype} for ${originalname}`);
          results.push({ error: `Định dạng tệp không hỗ trợ: ${mimetype}`, originalname });
          continue;
        }

        let fileName = `${Date.now()}-${originalname.replace(/\s+/g, '_')}`;
        
        if (isImage) {
          console.log(`[Upload] Image: ${originalname} (${size} bytes)`);
          let processedBuffer;
          let fileExt = '.webp';
          try {
            const metadata = await sharp(buffer).metadata();
            if (metadata.width && metadata.height && (metadata.width > 8000 || metadata.height > 8000)) {
              processedBuffer = buffer;
              fileExt = path.extname(originalname) || '.png';
            } else {
              processedBuffer = await sharp(buffer)
                .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
                .webp({ quality: 75 })
                .toBuffer();
              fileExt = '.webp';
            }
          } catch (sharpErr) {
            console.error("[Upload] Sharp failed, using original:", sharpErr);
            processedBuffer = buffer;
            fileExt = path.extname(originalname) || '.png';
          }
          
          const fileNameProcessed = `${Date.now()}-${path.parse(originalname).name.replace(/\s+/g, '_')}${fileExt}`;
          const hash = crypto.createHash('md5').update(processedBuffer).digest('hex');
          const finalSize = processedBuffer.length;

          // Deduplication
          const [existing] = await pool.query("SELECT * FROM media WHERE hash = ?", [hash]);
          if (Array.isArray(existing) && existing.length > 0) {
            results.push({ 
              id: (existing[0] as any).id, 
              url: (existing[0] as any).url, 
              name: (existing[0] as any).name,
              originalname
            });
            continue;
          }

          const fileUrl = await uploadToFTP(processedBuffer, fileNameProcessed);
          const [result] = await pool.query(
            "INSERT INTO media (name, url, type, size, original_name, hash) VALUES (?, ?, ?, ?, ?, ?)",
            [fileNameProcessed, fileUrl, 'image', finalSize, originalname, hash]
          );
          
          results.push({ id: (result as any).insertId, url: fileUrl, name: fileNameProcessed, originalname });
        } else {
          console.log(`[Upload] Video: ${originalname}`);
          const fileUrl = await uploadToFTP(buffer, fileName);
          const [result] = await pool.query(
            "INSERT INTO media (name, url, type, size, original_name) VALUES (?, ?, ?, ?, ?)",
            [fileName, fileUrl, isVideo ? 'video' : 'image', size, originalname]
          );
          results.push({ id: (result as any).insertId, url: fileUrl, name: fileName, type: isVideo ? 'video' : 'image', originalname });
        }
      }
      res.json(results);
    } catch (err: any) {
      console.error("[Upload] Logic error:", err);
      res.status(500).json({ error: "Lỗi xử lý tải lên: " + (err.message || "Unknown error") });
    }
  });

  app.post("/api/media/import-url", checkRole(['admin', 'editor']), async (req, res) => {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: "URL is required" });

    console.log(`[Import] Importing image from URL: ${url}`);

    try {
      // Check if this URL has already been imported to prevent duplicates
      const [existing] = await pool.query("SELECT * FROM media WHERE source_url = ?", [url]);
      if (Array.isArray(existing) && existing.length > 0) {
        console.log(`[Import] URL already imported: ${url}`);
        return res.json(existing[0]);
      }

      const response = await fetchImage(url);
      if (!response || !response.data) {
        throw new Error("Không thể tải dữ liệu từ URL cung cấp.");
      }
      
      const buffer = Buffer.from(response.data);
      const mimetype = response.headers['content-type'] || 'image/jpeg';
      
      console.log(`[Import] Fetched image: ${mimetype}, size: ${buffer.length} bytes`);
      let originalname = 'imported_image';
      try {
        originalname = path.basename(new URL(url).pathname) || 'imported_image';
      } catch (e) {
        console.warn("Could not parse filename from URL, using default");
      }

      if (!mimetype.startsWith('image/')) {
        console.error(`URL is not an image. MimeType: ${mimetype}`);
        return res.status(400).json({ error: "URL is not an image" });
      }

      // Compress image to WebP and upload to FTP for persistence
      let compressedBuffer;
      try {
        compressedBuffer = await sharp(buffer)
          .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 75 })
          .toBuffer();
        console.log(`[Import] Image compressed: ${compressedBuffer.length} bytes`);
      } catch (sharpErr) {
        console.error("[Import] Sharp compression failed:", sharpErr);
        // Fallback to original buffer if compression fails
        compressedBuffer = buffer;
      }
      
        const fileNameWebp = `${Date.now()}-${path.parse(originalname).name.replace(/\s+/g, '_')}.webp`;
        
        // Calculate hash for deduplication
        const hash = crypto.createHash('md5').update(compressedBuffer).digest('hex');
        const finalSize = compressedBuffer.length;
        
        const [existingByHash] = await pool.query("SELECT * FROM media WHERE hash = ?", [hash]);
        if (Array.isArray(existingByHash) && existingByHash.length > 0) {
          console.log(`[Import] Image already exists by hash: ${url}`);
          return res.json(existingByHash[0]);
        }

        // Fallback: check by original_name and size if hash is missing
        const [existingByMeta] = await pool.query("SELECT * FROM media WHERE original_name = ? AND size = ?", [originalname, finalSize]);
        if (Array.isArray(existingByMeta) && existingByMeta.length > 0) {
          console.log(`[Import] Image already exists by meta: ${url}`);
          return res.json(existingByMeta[0]);
        }

        const fileUrl = await uploadToFTP(compressedBuffer, fileNameWebp);

        const [result] = await pool.query(
          "INSERT INTO media (name, url, type, size, original_name, source_url, hash) VALUES (?, ?, ?, ?, ?, ?, ?)",
          [fileNameWebp, fileUrl, 'image', finalSize, originalname, url, hash]
        );

      console.log(`Successfully imported image to FTP: ${fileNameWebp}`);

      res.json({
        id: (result as any).insertId,
        name: fileNameWebp,
        url: fileUrl,
        type: 'image',
        size: finalSize,
        original_name: originalname
      });
    } catch (err) {
      console.error("Import error details:", err);
      res.status(500).json({ error: "Failed to import image: " + (err instanceof Error ? err.message : String(err)) });
    }
  });

  app.delete("/api/media/:id", checkRole(['admin', 'editor']), async (req, res) => {
    const { id } = req.params;
    try {
      const [rows] = await pool.query("SELECT * FROM media WHERE id = ?", [id]);
      const file = (rows as any[])[0];
      if (!file) return res.status(404).json({ error: "Không tìm thấy tệp tin trong cơ sở dữ liệu" });

      console.log(`[Media] Deleting file: ${file.name} (ID: ${id})`);

      // Try to delete from FTP if it's an FTP URL
      if (file.url && file.url.startsWith('http')) {
        try {
          await deleteFromFTP(file.name);
        } catch (ftpErr) {
          console.warn(`[Media] FTP deletion failed for ${file.name}, continuing with DB deletion:`, ftpErr.message);
        }
      } else {
        // Local deletion
        const filePath = path.join(uploadsDir, file.name);
        if (fs.existsSync(filePath)) {
          try {
            fs.unlinkSync(filePath);
          } catch (fsErr) {
            console.warn(`[Media] Local file deletion failed for ${file.name}:`, fsErr.message);
          }
        }
      }

      await pool.query("DELETE FROM media WHERE id = ?", [id]);
      res.json({ success: true, message: "Đã xóa tệp tin thành công" });
    } catch (err) {
      console.error("Delete media error:", err);
      res.status(500).json({ error: "Lỗi hệ thống khi xóa tệp tin: " + (err instanceof Error ? err.message : String(err)) });
    }
  });

  app.post("/api/media/sync-from-ftp", checkRole(['admin']), async (req, res) => {
    console.log("[Media] Starting Sync from FTP...");
    const client = new ftp.Client();
    client.ftp.verbose = true;
    (client.ftp as any).timeout = 60000;
    (client.ftp as any).ipFamily = 4;
    try {
      const { host, user, password, port, secure, remotePath, publicUrl } = await getFTPSettings();

      if (!host || !user || !password) {
        return res.status(400).json({ error: "Cấu hình FTP chưa đầy đủ. Vui lòng kiểm tra lại trong phần Cài đặt." });
      }

      console.log(`[Media] Connecting to FTP host: ${host}:${port}, dir: ${remotePath}`);
      await client.access({ host, user, password, port, secure, secureOptions: { rejectUnauthorized: false } });
      
      await navigateToFTPDir(client, remotePath);
      
      const list = await client.list();
      console.log(`[Media] Found ${list.length} items on FTP server`);
      
      const cleanPublicUrl = publicUrl.endsWith('/') ? publicUrl : publicUrl + '/';
      
      let added = 0;
      let existing = 0;
      
      for (const file of list) {
        if (file.isFile) {
          // Check if file already exists in DB by name
          const [existingRows] = await pool.query("SELECT id FROM media WHERE name = ?", [file.name]);
          if ((existingRows as any[]).length === 0) {
            const type = file.name.match(/\.(mp4|webm|ogg)$/i) ? 'video' : 'image';
            const url = `${cleanPublicUrl}${file.name}`;
            await pool.query(
              "INSERT INTO media (name, url, type, size, original_name) VALUES (?, ?, ?, ?, ?)",
              [file.name, url, type, file.size, file.name]
            );
            added++;
          } else {
            existing++;
          }
        }
      }
      
      res.json({ 
        success: true, 
        message: `Đồng bộ hoàn tất. Đã thêm ${added} tệp mới, bỏ qua ${existing} tệp đã có.`,
        added, 
        existing, 
        total: list.length 
      });
    } catch (err) {
      console.error("Sync from FTP error:", err);
      res.status(500).json({ error: "Không thể kết nối hoặc đọc dữ liệu từ FTP: " + (err instanceof Error ? err.message : String(err)) });
    } finally {
      client.close();
    }
  });

  app.post("/api/media/deduplicate", checkRole(['admin']), async (req, res) => {
    console.log("[Media] Starting Deduplication...");
    try {
      let removedCount = 0;

      // 1. Deduplicate by hash (most reliable)
      const [byHash] = await pool.query(`
        SELECT hash, COUNT(*) as count 
        FROM media 
        WHERE hash IS NOT NULL AND hash != ''
        GROUP BY hash 
        HAVING count > 1
      `);

      for (const row of (byHash as any[])) {
        const [duplicates] = await pool.query(
          "SELECT id, name FROM media WHERE hash = ? ORDER BY id ASC", 
          [row.hash]
        );
        const dups = duplicates as any[];
        for (let i = 1; i < dups.length; i++) {
          await pool.query("DELETE FROM media WHERE id = ?", [dups[i].id]);
          removedCount++;
        }
      }

      // 2. Deduplicate by source_url
      const [bySourceUrl] = await pool.query(`
        SELECT source_url, COUNT(*) as count 
        FROM media 
        WHERE source_url IS NOT NULL AND source_url != ''
        GROUP BY source_url 
        HAVING count > 1
      `);

      for (const row of (bySourceUrl as any[])) {
        const [duplicates] = await pool.query(
          "SELECT id, name FROM media WHERE source_url = ? ORDER BY id ASC", 
          [row.source_url]
        );
        const dups = duplicates as any[];
        for (let i = 1; i < dups.length; i++) {
          await pool.query("DELETE FROM media WHERE id = ?", [dups[i].id]);
          removedCount++;
        }
      }

      // 3. Deduplicate by original_name and size
      const [byNameAndSize] = await pool.query(`
        SELECT original_name, size, COUNT(*) as count 
        FROM media 
        WHERE original_name IS NOT NULL AND original_name != ''
        GROUP BY original_name, size 
        HAVING count > 1
      `);

      for (const row of (byNameAndSize as any[])) {
        const [duplicates] = await pool.query(
          "SELECT id, name FROM media WHERE original_name = ? AND size = ? ORDER BY id ASC", 
          [row.original_name, row.size]
        );
        const dups = duplicates as any[];
        for (let i = 1; i < dups.length; i++) {
          await pool.query("DELETE FROM media WHERE id = ?", [dups[i].id]);
          removedCount++;
        }
      }

      // 4. Aggressive: Deduplicate by size only for all images
      const [bySizeOnly] = await pool.query(`
        SELECT size, COUNT(*) as count 
        FROM media 
        WHERE type = 'image'
        GROUP BY size 
        HAVING count > 1
      `);

      for (const row of (bySizeOnly as any[])) {
        const [duplicates] = await pool.query(
          "SELECT id, name, source_url FROM media WHERE type = 'image' AND size = ? ORDER BY source_url DESC, id ASC", 
          [row.size]
        );
        const dups = duplicates as any[];
        // Keep the first one (preferring ones with source_url due to ORDER BY), delete the rest
        for (let i = 1; i < dups.length; i++) {
          await pool.query("DELETE FROM media WHERE id = ?", [dups[i].id]);
          removedCount++;
        }
      }

      res.json({ success: true, message: `Đã xóa ${removedCount} bản ghi trùng lặp.`, removedCount });
    } catch (err) {
      console.error("Deduplicate error:", err);
      res.status(500).json({ error: "Lỗi khi xóa trùng lặp: " + (err instanceof Error ? err.message : String(err)) });
    }
  });

  app.post("/api/media/cleanup-missing", checkRole(['admin']), async (req, res) => {
    console.log("[Media] Starting Cleanup of missing files...");
    const client = new ftp.Client();
    client.ftp.verbose = true;
    (client.ftp as any).timeout = 60000;
    (client.ftp as any).ipFamily = 4;
    try {
      const { host, user, password, port, secure, remotePath } = await getFTPSettings();

      if (!host || !user || !password) {
        return res.status(400).json({ error: "Cấu hình FTP chưa đầy đủ." });
      }

      await client.access({ host, user, password, port, secure, secureOptions: { rejectUnauthorized: false } });
      
      await navigateToFTPDir(client, remotePath);
      const list = await client.list();
      const ftpFiles = new Set(list.map(f => f.name));
      
      const [mediaRows] = await pool.query("SELECT * FROM media");
      const mediaFiles = mediaRows as any[];
      
      let deleted = 0;
      for (const media of mediaFiles) {
        // Only cleanup files that are supposed to be on FTP
        if (media.url && media.url.startsWith('http') && !ftpFiles.has(media.name)) {
          await pool.query("DELETE FROM media WHERE id = ?", [media.id]);
          deleted++;
        }
      }
      
      res.json({ 
        success: true, 
        message: `Đã dọn dẹp xong. Đã xóa ${deleted} bản ghi không còn tệp tin trên host.`,
        deleted 
      });
    } catch (err) {
      console.error("Cleanup missing error:", err);
      res.status(500).json({ error: "Lỗi khi dọn dẹp dữ liệu: " + err.message });
    } finally {
      client.close();
    }
  });

  app.post("/api/media/delete-all", checkRole(['admin']), async (req, res) => {
    console.log("[Media] Deleting all media records from database...");
    try {
      await pool.query("DELETE FROM media");
      res.json({ success: true, message: "Đã xóa toàn bộ bản ghi media trong cơ sở dữ liệu." });
    } catch (err) {
      console.error("Delete all media error:", err);
      res.status(500).json({ error: "Lỗi khi xóa dữ liệu media: " + (err instanceof Error ? err.message : String(err)) });
    }
  });

  app.post("/api/media/sync-all", checkRole(['admin']), async (req, res) => {
    const { originUrl } = req.body;
    if (!originUrl) return res.status(400).json({ error: "Origin URL is required" });

    const cleanOriginUrl = originUrl.endsWith('/') ? originUrl.slice(0, -1) : originUrl;
    
    try {
      // Save originUrl to settings for future proxy/cache
      await pool.query(
        "INSERT INTO settings (setting_key, setting_value) VALUES ('origin_url', ?) ON DUPLICATE KEY UPDATE setting_value = ?",
        [cleanOriginUrl, cleanOriginUrl]
      );

      const [rows] = await pool.query("SELECT * FROM media");
      const mediaFiles = rows as any[];
      const results = {
        total: mediaFiles.length,
        synced: 0,
        skipped: 0,
        failed: 0,
        errors: [] as string[]
      };

      for (const file of mediaFiles) {
        // Skip if already on FTP (starts with http)
        if (file.url.startsWith('http')) {
          results.skipped++;
          continue;
        }

        try {
          const sourceUrl = `${cleanOriginUrl}${file.url}`;
          console.log(`[Sync] Downloading and uploading to FTP: ${sourceUrl}`);
          
          const response = await axios.get(sourceUrl, { 
            responseType: 'arraybuffer',
            timeout: 15000,
            headers: { 'User-Agent': 'AIS-Sync-Service' }
          });
          
          if (response.status === 200) {
            const buffer = Buffer.from(response.data);
            const compressedBuffer = await sharp(buffer)
              .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
              .webp({ quality: 75 })
              .toBuffer();
            
            const fileNameWebp = `${Date.now()}-${path.parse(file.name).name.replace(/\s+/g, '_')}.webp`;
            const publicUrl = await uploadToFTP(compressedBuffer, fileNameWebp);
            
            await pool.query("UPDATE media SET url = ?, size = ?, name = ? WHERE id = ?", [publicUrl, compressedBuffer.length, fileNameWebp, file.id]);
            
            results.synced++;
            console.log(`[Sync] Success (FTP): ${fileNameWebp}`);
          } else {
            throw new Error(`Status ${response.status}`);
          }
        } catch (err) {
          console.error(`[Sync] Failed ${file.name}:`, err instanceof Error ? err.message : String(err));
          results.failed++;
          results.errors.push(`${file.name}: ${err instanceof Error ? err.message : String(err)}`);
        }
      }

      res.json(results);
    } catch (err) {
      console.error("Sync all error:", err);
      res.status(500).json({ error: "Failed to perform sync operation" });
    }
  });

  // Users
  app.post("/api/login", async (req, res) => {
    const { email, password } = req.body;
    console.log(`Login attempt for: ${email}`);
    try {
      const [rows] = await pool.query(
        "SELECT * FROM users WHERE email = ?",
        [email]
      );
      const user = (rows as any[])[0];
      if (user) {
        const isMatch = await bcrypt.compare(password, user.password);
        if (isMatch) {
          console.log(`Login successful for: ${email}`);
          res.json({ id: user.id, username: user.username, email: user.email, role: user.role });
        } else {
          console.log(`Login failed: Invalid password for ${email}`);
          res.status(401).json({ error: "Email hoặc mật khẩu không đúng" });
        }
      } else {
        console.log(`Login failed: User not found for ${email}`);
        res.status(401).json({ error: "Email hoặc mật khẩu không đúng" });
      }
    } catch (err) {
      console.error("Login API Error:", err);
      res.status(500).json({ error: "Lỗi hệ thống khi đăng nhập" });
    }
  });

  app.post("/api/change-password", async (req, res) => {
    const { userId, oldPassword, newPassword } = req.body;
    try {
      // Verify old password
      const [rows] = await pool.query(
        "SELECT * FROM users WHERE id = ?",
        [userId]
      );
      const user = (rows as any[])[0];
      
      if (!user) {
        return res.status(404).json({ error: "Người dùng không tồn tại" });
      }

      const isMatch = await bcrypt.compare(oldPassword, user.password);
      if (!isMatch) {
        return res.status(401).json({ error: "Mật khẩu cũ không chính xác" });
      }

      // Update to new password
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await pool.query(
        "UPDATE users SET password = ? WHERE id = ?",
        [hashedPassword, userId]
      );
      
      res.json({ success: true, message: "Đổi mật khẩu thành công" });
    } catch (err) {
      console.error("Change Password Error:", err);
      res.status(500).json({ error: "Lỗi hệ thống khi đổi mật khẩu" });
    }
  });

  app.get("/api/users", checkRole(['admin']), async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT id, username, email, role, created_at FROM users ORDER BY created_at DESC");
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  app.post("/api/users", checkRole(['admin']), async (req, res) => {
    const { username, email, password, role } = req.body;
    try {
      const hashedPassword = await bcrypt.hash(password || 'admin123', 10);
      const [result] = await pool.query(
        "INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)",
        [username, email, hashedPassword, role || 'user']
      );
      res.json({ id: (result as any).insertId, username, email, role });
    } catch (err) {
      res.status(500).json({ error: "Failed to create user" });
    }
  });

  app.patch("/api/users/:id", checkRole(['admin']), async (req, res) => {
    const { id } = req.params;
    const { username, email, password, role } = req.body;
    try {
      let query = "UPDATE users SET username = ?, email = ?, role = ? WHERE id = ?";
      let params = [username, email, role, id];
      
      if (password) {
        const hashedPassword = await bcrypt.hash(password, 10);
        query = "UPDATE users SET username = ?, email = ?, password = ?, role = ? WHERE id = ?";
        params = [username, email, hashedPassword, role, id];
      }
      
      await pool.query(query, params);
      res.json({ id, username, email, role });
    } catch (err) {
      res.status(500).json({ error: "Failed to update user" });
    }
  });

  app.delete("/api/users/:id", checkRole(['admin']), async (req, res) => {
    const { id } = req.params;
    try {
      await pool.query("DELETE FROM users WHERE id = ?", [id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete user" });
    }
  });

  // Orders
  app.get("/api/orders", checkRole(['admin', 'editor']), async (req, res) => {
    try {
      const [rows] = await pool.query(`
        SELECT o.*, p.name as product_name, c.name as customer_name 
        FROM orders o 
        LEFT JOIN products p ON o.product_id = p.id 
        LEFT JOIN customers c ON o.customer_id = c.id 
        ORDER BY o.order_date DESC, o.id DESC
      `);
      res.json(rows);
    } catch (err) {
      console.error("Fetch orders error:", err);
      res.status(500).json({ error: "Failed to fetch orders" });
    }
  });

  app.post("/api/orders", checkRole(['admin', 'editor']), async (req, res) => {
    const { 
      order_date, warehouse, order_code, tracking_code, 
      knn_date, kvn_date, received_date, product_id, 
      customer_id, order_link, quantity, unit_price_foreign, 
      exchange_rate, actual_weight_cost, selling_price, 
      customer_weight_cost, payment_status
    } = req.body;

    const q = parseFloat(quantity) || 0;
    const upf = parseFloat(unit_price_foreign) || 0;
    const er = parseFloat(exchange_rate) || 0;
    const awc = parseFloat(actual_weight_cost) || 0;
    const sp = parseFloat(selling_price) || 0;
    const cwc = parseFloat(customer_weight_cost) || 0;

    const purchase_price_vnd = q * upf * er;
    const profit = sp + cwc - awc - purchase_price_vnd;

    let final_order_code = order_code;
    if (!final_order_code) {
      const dateStr = new Date().toISOString().split('T')[0].replace(/-/g, '');
      const randomStr = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
      final_order_code = `ORD-${dateStr}-${randomStr}`;
    }

    try {
      const [result] = await pool.query(
        `INSERT INTO orders (
          order_date, warehouse, order_code, tracking_code, 
          knn_date, kvn_date, received_date, product_id, 
          customer_id, order_link, quantity, unit_price_foreign, 
          exchange_rate, purchase_price_vnd, actual_weight_cost, 
          selling_price, customer_weight_cost, profit, payment_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          order_date || null, warehouse || '', final_order_code, tracking_code || '',
          knn_date || null, kvn_date || null, received_date || null, product_id || null,
          customer_id || null, order_link || '', q, upf, er, 
          purchase_price_vnd, awc, sp, cwc, profit, payment_status || 'pending'
        ]
      );
      res.json({ id: (result as any).insertId, ...req.body, order_code: final_order_code, purchase_price_vnd, profit });
    } catch (err) {
      console.error("Create order error:", err);
      res.status(500).json({ error: "Failed to create order" });
    }
  });

  app.patch("/api/orders/:id", checkRole(['admin', 'editor']), async (req, res) => {
    const { id } = req.params;
    const fields = { ...req.body };
    
    try {
      // Get current values to recalculate
      const [currentRows]: any = await pool.query("SELECT * FROM orders WHERE id = ?", [id]);
      if (currentRows.length === 0) return res.status(404).json({ error: "Order not found" });
      const current = currentRows[0];

      // Update fields
      const updated = { ...current, ...fields };
      
      const q = parseFloat(updated.quantity) || 0;
      const upf = parseFloat(updated.unit_price_foreign) || 0;
      const er = parseFloat(updated.exchange_rate) || 0;
      const awc = parseFloat(updated.actual_weight_cost) || 0;
      const sp = parseFloat(updated.selling_price) || 0;
      const cwc = parseFloat(updated.customer_weight_cost) || 0;

      updated.purchase_price_vnd = q * upf * er;
      updated.profit = sp + cwc - awc - updated.purchase_price_vnd;

      const keys = Object.keys(updated).filter(k => ![ 'id', 'created_at', 'product_name', 'customer_name' ].includes(k));
      const setClause = keys.map(key => `${key} = ?`).join(', ');
      const values = keys.map(key => updated[key]);

      await pool.query(`UPDATE orders SET ${setClause} WHERE id = ?`, [...values, id]);
      
      res.json({ success: true, purchase_price_vnd: updated.purchase_price_vnd, profit: updated.profit });
    } catch (err) {
      console.error("Update order error:", err);
      res.status(500).json({ error: "Failed to update order" });
    }
  });

  app.delete("/api/orders/:id", checkRole(['admin', 'editor']), async (req, res) => {
    const { id } = req.params;
    try {
      await pool.query("DELETE FROM orders WHERE id = ?", [id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete order" });
    }
  });

  // --- Customer Groups API ---
  app.get("/api/customer-groups", async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT * FROM customer_groups ORDER BY created_at DESC");
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch customer groups" });
    }
  });

  app.post("/api/customer-groups", async (req, res) => {
    const { name, description } = req.body;
    try {
      const [result] = await pool.query(
        "INSERT INTO customer_groups (name, description) VALUES (?, ?)",
        [name, description]
      );
      res.json({ id: (result as any).insertId, name, description });
    } catch (err) {
      res.status(500).json({ error: "Failed to create customer group" });
    }
  });

  app.delete("/api/customer-groups/:id", async (req, res) => {
    const { id } = req.params;
    try {
      await pool.query("DELETE FROM customer_groups WHERE id = ?", [id]);
      res.json({ message: "Customer group deleted" });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete customer group" });
    }
  });

  app.put("/api/customer-groups/:id", async (req, res) => {
    const { id } = req.params;
    const { name, description } = req.body;
    try {
      await pool.query(
        "UPDATE customer_groups SET name = ?, description = ? WHERE id = ?",
        [name, description, id]
      );
      res.json({ id, name, description });
    } catch (err) {
      res.status(500).json({ error: "Failed to update customer group" });
    }
  });

  // --- Customers API ---
  app.get("/api/customers", checkRole(['admin', 'editor']), async (req, res) => {
    try {
      const [rows] = await pool.query(`
        SELECT c.*, cg.name as group_name 
        FROM customers c 
        LEFT JOIN customer_groups cg ON c.group_id = cg.id 
        ORDER BY c.created_at DESC
      `);
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch customers" });
    }
  });

  app.post("/api/customers", checkRole(['admin', 'editor']), async (req, res) => {
    const { name, email, phone, address, group_id } = req.body;
    try {
      const [result] = await pool.query(
        "INSERT INTO customers (name, email, phone, address, group_id) VALUES (?, ?, ?, ?, ?)",
        [name, email, phone, address, group_id || null]
      );
      res.json({ id: (result as any).insertId, name, email, phone, address, group_id });
    } catch (err) {
      res.status(500).json({ error: "Failed to create customer" });
    }
  });

  app.delete("/api/customers/:id", checkRole(['admin', 'editor']), async (req, res) => {
    const { id } = req.params;
    try {
      await pool.query("DELETE FROM customers WHERE id = ?", [id]);
      res.json({ message: "Customer deleted" });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete customer" });
    }
  });

  app.put("/api/customers/:id", async (req, res) => {
    const { id } = req.params;
    const { name, email, phone, address, group_id } = req.body;
    try {
      await pool.query(
        "UPDATE customers SET name = ?, email = ?, phone = ?, address = ?, group_id = ? WHERE id = ?",
        [name, email, phone, address, group_id || null, id]
      );
      res.json({ id, name, email, phone, address, group_id });
    } catch (err) {
      res.status(500).json({ error: "Failed to update customer" });
    }
  });

  // --- Warehouses API ---
  app.get("/api/warehouses", checkRole(['admin', 'editor']), async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT * FROM warehouses ORDER BY created_at DESC");
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch warehouses" });
    }
  });

  app.post("/api/warehouses", checkRole(['admin', 'editor']), async (req, res) => {
    const { name, address } = req.body;
    try {
      const [result] = await pool.query(
        "INSERT INTO warehouses (name, address) VALUES (?, ?)",
        [name, address]
      );
      res.json({ id: (result as any).insertId, name, address });
    } catch (err) {
      res.status(500).json({ error: "Failed to create warehouse" });
    }
  });

  app.put("/api/warehouses/:id", async (req, res) => {
    const { id } = req.params;
    const { name, address } = req.body;
    try {
      await pool.query(
        "UPDATE warehouses SET name = ?, address = ? WHERE id = ?",
        [name, address, id]
      );
      res.json({ id, name, address });
    } catch (err) {
      res.status(500).json({ error: "Failed to update warehouse" });
    }
  });

  app.delete("/api/warehouses/:id", checkRole(['admin', 'editor']), async (req, res) => {
    const { id } = req.params;
    try {
      await pool.query("DELETE FROM warehouses WHERE id = ?", [id]);
      res.json({ message: "Warehouse deleted" });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete warehouse" });
    }
  });

  // --- Product Categories API ---
  app.get("/api/product-categories", async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT * FROM product_categories ORDER BY name ASC");
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch categories" });
    }
  });

  app.post("/api/product-categories", checkRole(['admin', 'editor']), async (req, res) => {
    const { name, alias, description } = req.body;
    try {
      const [result] = await pool.query(
        "INSERT INTO product_categories (name, alias, description) VALUES (?, ?, ?)",
        [name, alias || generateAlias(name), description]
      );
      const id = (result as any).insertId;
      
      let finalAlias = alias;
      if (!finalAlias) {
        finalAlias = `${generateAlias(name)}-${id}`;
        await pool.query("UPDATE product_categories SET alias = ? WHERE id = ?", [finalAlias, id]);
      }
      
      res.json({ id, name, alias: finalAlias, description });
    } catch (err) {
      res.status(500).json({ error: "Failed to create category" });
    }
  });

  app.put("/api/product-categories/:id", checkRole(['admin', 'editor']), async (req, res) => {
    const { id } = req.params;
    const { name, alias, description } = req.body;
    try {
      const finalAlias = alias || `${generateAlias(name)}-${id}`;
      await pool.query(
        "UPDATE product_categories SET name = ?, alias = ?, description = ? WHERE id = ?",
        [name, finalAlias, description, id]
      );
      res.json({ id, name, alias: finalAlias, description });
    } catch (err) {
      res.status(500).json({ error: "Failed to update category" });
    }
  });

  app.delete("/api/product-categories/:id", checkRole(['admin', 'editor']), async (req, res) => {
    const { id } = req.params;
    try {
      await pool.query("DELETE FROM product_categories WHERE id = ?", [id]);
      res.json({ message: "Category deleted" });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete category" });
    }
  });

  // --- Brands API ---
  app.get("/api/brands", async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT * FROM brands ORDER BY name ASC");
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch brands" });
    }
  });

  app.post("/api/brands", checkRole(['admin', 'editor']), async (req, res) => {
    const { name, brand_code, description, logo_url } = req.body;
    try {
      const [result] = await pool.query(
        "INSERT INTO brands (name, brand_code, alias, description, logo_url) VALUES (?, ?, ?, ?, ?)",
        [name, brand_code || null, generateAlias(name), description, logo_url]
      );
      const id = (result as any).insertId;
      const finalAlias = `${generateAlias(name)}-${id}`;
      await pool.query("UPDATE brands SET alias = ? WHERE id = ?", [finalAlias, id]);
      res.json({ id, name, brand_code, alias: finalAlias, description, logo_url });
    } catch (err) {
      res.status(500).json({ error: "Failed to create brand" });
    }
  });

  app.put("/api/brands/:id", checkRole(['admin', 'editor']), async (req, res) => {
    const { id } = req.params;
    const { name, brand_code, description, logo_url, alias: providedAlias } = req.body;
    try {
      const alias = providedAlias || `${generateAlias(name)}-${id}`;
      await pool.query(
        "UPDATE brands SET name = ?, brand_code = ?, alias = ?, description = ?, logo_url = ? WHERE id = ?",
        [name, brand_code || null, alias, description, logo_url, id]
      );
      res.json({ id, name, brand_code, alias, description, logo_url });
    } catch (err) {
      res.status(500).json({ error: "Failed to update brand" });
    }
  });

  app.delete("/api/brands/:id", checkRole(['admin', 'editor']), async (req, res) => {
    const { id } = req.params;
    try {
      // Check if brand is in use
      const [products] = await pool.query("SELECT id FROM products WHERE brand_id = ? LIMIT 1", [id]);
      if ((products as any[]).length > 0) {
        return res.status(400).json({ error: "Không thể xóa thương hiệu đang được sử dụng cho sản phẩm. Vui lòng xóa hoặc thay đổi thương hiệu của các sản phẩm liên quan trước." });
      }
      await pool.query("DELETE FROM brands WHERE id = ?", [id]);
      res.json({ message: "Brand deleted" });
    } catch (err) {
      console.error("Delete brand error:", err);
      res.status(500).json({ error: "Failed to delete brand" });
    }
  });

  app.delete("/api/brands/bulk", checkRole(['admin', 'editor']), async (req, res) => {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) return res.status(400).json({ error: "Invalid IDs" });
    try {
      // Check if any brand is in use
      const [products] = await pool.query("SELECT brand_id FROM products WHERE brand_id IN (?)", [ids]);
      const usedBrandIds = (products as any[]).map(p => p.brand_id);
      const brandsToDelete = ids.filter(id => !usedBrandIds.includes(id));
      
      if (brandsToDelete.length > 0) {
        await pool.query("DELETE FROM brands WHERE id IN (?)", [brandsToDelete]);
      }
      
      res.json({ 
        success: brandsToDelete.length, 
        failed: ids.length - brandsToDelete.length,
        message: `Deleted ${brandsToDelete.length} brands. ${ids.length - brandsToDelete.length} brands were in use.`
      });
    } catch (err) {
      console.error("Bulk delete brands error:", err);
      res.status(500).json({ error: "Failed to delete brands" });
    }
  });

  app.delete("/api/product-categories/bulk", checkRole(['admin', 'editor']), async (req, res) => {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) return res.status(400).json({ error: "Invalid IDs" });
    try {
      // Check if any category is in use
      const [products] = await pool.query("SELECT category_id FROM products WHERE category_id IN (?)", [ids]);
      const usedCategoryIds = (products as any[]).map(p => p.category_id);
      const categoriesToDelete = ids.filter(id => !usedCategoryIds.includes(id));
      
      if (categoriesToDelete.length > 0) {
        await pool.query("DELETE FROM product_categories WHERE id IN (?)", [categoriesToDelete]);
      }
      
      res.json({ 
        success: categoriesToDelete.length, 
        failed: ids.length - categoriesToDelete.length,
        message: `Deleted ${categoriesToDelete.length} categories. ${ids.length - categoriesToDelete.length} categories were in use.`
      });
    } catch (err) {
      console.error("Bulk delete categories error:", err);
      res.status(500).json({ error: "Failed to delete categories" });
    }
  });

  // --- Google Sheets Sync API ---
  const getRedirectUri = (req: any) => {
    if (process.env.APP_URL) {
      return `${process.env.APP_URL.replace(/\/$/, "")}/api/auth/google/callback`;
    }
    const host = req.headers.host;
    const protocol = req.secure || req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
    return `${protocol}://${host}/api/auth/google/callback`;
  };

  const saveGoogleOAuthTokens = async (accessToken: string, refreshToken: string | null, expiresIn: number) => {
    const expiresAt = Date.now() + (expiresIn * 1000);
    const [existing] = await pool.query("SELECT id, refresh_token FROM google_oauth_tokens ORDER BY id DESC LIMIT 1");
    if (Array.isArray(existing) && existing.length > 0) {
      const prevId = (existing[0] as any).id;
      const prevRefreshToken = (existing[0] as any).refresh_token;
      const finalRefreshToken = refreshToken || prevRefreshToken;
      await pool.query(
        "UPDATE google_oauth_tokens SET access_token = ?, refresh_token = ?, expires_at = ? WHERE id = ?",
        [accessToken, finalRefreshToken, expiresAt, prevId]
      );
    } else {
      await pool.query(
        "INSERT INTO google_oauth_tokens (access_token, refresh_token, expires_at) VALUES (?, ?, ?)",
        [accessToken, refreshToken || null, expiresAt]
      );
    }
  };

  const getValidAccessToken = async (): Promise<string | null> => {
    try {
      const [rows] = await pool.query("SELECT * FROM google_oauth_tokens ORDER BY id DESC LIMIT 1");
      if (!Array.isArray(rows) || rows.length === 0) {
        return null;
      }
      const tokenData = rows[0] as any;
      const now = Date.now();
      
      // Still valid (leaving 5-min buffer)
      if (tokenData.expires_at && tokenData.expires_at > now + 300000) {
        return tokenData.access_token;
      }
      
      // If expired but we have a refresh token, refresh it!
      if (tokenData.refresh_token) {
        console.log("[Google OAuth] Token expired. Refreshing...");
        const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || process.env.CLIENT_ID;
        const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || process.env.CLIENT_SECRET;
        
        if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
          console.warn("[Google OAuth] Cannot refresh token because client ID/secret are missing from environment.");
          return null;
        }

        const response = await axios.post('https://oauth2.googleapis.com/token', {
          client_id: GOOGLE_CLIENT_ID,
          client_secret: GOOGLE_CLIENT_SECRET,
          refresh_token: tokenData.refresh_token,
          grant_type: 'refresh_token',
        }, {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        });
        
        const newAccessToken = response.data.access_token;
        const newRefreshToken = response.data.refresh_token || tokenData.refresh_token;
        const expiresIn = response.data.expires_in || 3600;
        
        await saveGoogleOAuthTokens(newAccessToken, newRefreshToken, expiresIn);
        return newAccessToken;
      }
    } catch (err: any) {
      console.error("[Google OAuth] Failed to refresh token:", err.response?.data || err.message);
    }
    return null;
  };

  let currentSyncProgress = {
    total: 0,
    current: 0,
    status: 'idle',
    message: ''
  };

  const syncFromGoogleSheet = async (configId?: number) => {
    console.log(`[GSheet Sync] Starting sync... ${configId ? `for config ${configId}` : 'all active'}`);
    currentSyncProgress = { total: 0, current: 0, status: 'running', message: 'Đang khởi tạo...' };
    const connection = await pool.getConnection();
    try {
      let query = "SELECT * FROM gsheet_sync_configs";
      let params: any[] = [];
      if (configId) {
        query += " WHERE id = ?";
        params.push(configId);
      } else {
        query += " WHERE is_active = 1";
      }
      
      const [configs] = await connection.query(query, params);
      console.log(`[GSheet Sync] Found ${(configs as any[]).length} configs to process`);
      
      if ((configs as any[]).length === 0) {
        currentSyncProgress.status = 'completed';
        currentSyncProgress.message = configId ? 'Không tìm thấy cấu hình đồng bộ' : 'Không có cấu hình đồng bộ nào đang hoạt động';
        return [];
      }

      const syncResults = [];
      const workbooksToProcess: any[] = [];

      // Download and count
      for (const config of (configs as any[])) {
        try {
          console.log(`[GSheet Sync] Processing config ${config.id}: ${config.url}`);
          currentSyncProgress.message = `Đang tải dữ liệu từ Google Sheets...`;
          const { url, mapping } = config;
          const match = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
          if (!match) throw new Error("URL Google Sheets không hợp lệ");
          const spreadsheetId = match[1];
          const exportUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=xlsx`;
          
          const accessToken = await getValidAccessToken();
          const headers: any = {};
          if (accessToken) {
            console.log(`[GSheet Sync] Accessing spreadsheet with active Google OAuth token`);
            headers['Authorization'] = `Bearer ${accessToken}`;
          }
          
          const response = await axios.get(exportUrl, { headers, responseType: 'arraybuffer', timeout: 30000 });
          const workbook = XLSX.read(response.data, { type: 'buffer' });
          const parsedMapping = typeof mapping === 'string' ? JSON.parse(mapping) : mapping;
          
          let configTotal = 0;
          for (const [sheetName, sheetConfig] of Object.entries(parsedMapping)) {
            const sc = sheetConfig as any;
            if (!sc.is_active) {
              console.log(`[GSheet Sync] Sheet "${sheetName}" is not active, skipping count`);
              continue;
            }
            const sheet = workbook.Sheets[sheetName];
            if (!sheet) {
              console.warn(`[GSheet Sync] Sheet "${sheetName}" not found in workbook`);
              continue;
            }
            const data = XLSX.utils.sheet_to_json(sheet, { header: "A", defval: "", range: 0 }) as any[];
            if (data.length < 2) continue;
            
            // Filter out empty rows (rows where the mapped name column is empty)
            const nameCol = sc.mapping?.name;
            const rows = data.slice(2).filter(row => {
              if (!nameCol) return true; // If no mapping yet, count all
              const val = row[nameCol];
              return val !== undefined && val !== null && String(val).trim() !== "";
            });

            console.log(`[GSheet Sync] Sheet "${sheetName}" has ${rows.length} valid data rows`);
            configTotal += rows.length;
          }

          workbooksToProcess.push({ config, workbook, parsedMapping, total: configTotal });
          currentSyncProgress.total += configTotal;
        } catch (e: any) {
          console.error(`[GSheet Sync] Failed to download/parse config ${config.id}:`, e);
          syncResults.push({ configId: config.id, error: e.message, success: false });
        }
      }

      console.log(`[GSheet Sync] Total rows to process: ${currentSyncProgress.total}`);

      if (currentSyncProgress.total === 0) {
        if (syncResults.length > 0 && syncResults.some(r => !r.success)) {
          currentSyncProgress.status = 'error';
          currentSyncProgress.message = `Lỗi: ${syncResults[0].error}`;
        } else {
          currentSyncProgress.status = 'completed';
          currentSyncProgress.message = 'Không tìm thấy dữ liệu sản phẩm trong các sheet đã bật';
        }
        return syncResults;
      }

      // Process
      for (const item of workbooksToProcess) {
        const { config, workbook, parsedMapping } = item;
        try {
          console.log(`[GSheet Sync] Starting data processing for config ${config.id}`);
          let updatedCount = 0;
          let insertedCount = 0;

          const brandCache = new Map();
          const categoryCache = new Map();

          for (const [sheetName, sheetConfig] of Object.entries(parsedMapping)) {
            const sc = sheetConfig as any;
            if (!sc.is_active) continue;

            const sheet = workbook.Sheets[sheetName];
            if (!sheet) continue;

            const data = XLSX.utils.sheet_to_json(sheet, { header: "A", defval: "", range: 0 }) as any[];
            const currentMapping = sc.mapping;
            const nameCol = currentMapping?.name;
            const rows = data.slice(2).filter(row => {
              if (!nameCol) return true;
              const val = row[nameCol];
              return val !== undefined && val !== null && String(val).trim() !== "";
            });

            console.log(`[GSheet Sync] Processing ${rows.length} valid rows from sheet "${sheetName}"`);

            // Process in batches of 50 to avoid deadlocks and long transactions
            const BATCH_SIZE = 50;
            for (let i = 0; i < rows.length; i += BATCH_SIZE) {
              const batch = rows.slice(i, i + BATCH_SIZE);
              
              // Retry logic for deadlocks
              let retries = 3;
              while (retries > 0) {
                try {
                  await connection.beginTransaction();
                  
                  for (const row of batch) {
                    currentSyncProgress.current++;
                    currentSyncProgress.message = `Đang xử lý: ${currentSyncProgress.current}/${currentSyncProgress.total}`;
                    
                    const p: any = {
                      warehouse_id: config.warehouse_id || null
                    };
                    // Map columns to fields
                    Object.entries(currentMapping).forEach(([field, col]: [string, any]) => {
                      if (col && row[col] !== undefined) {
                        p[field] = row[col];
                      }
                    });

                    if (!p.name) continue; // Name is required

                    // Process brand
                    let brandId = null;
                    if (p.brand_name) {
                      const brandCode = p.brand_name.toString().trim();
                      if (brandCache.has(brandCode)) {
                        brandId = brandCache.get(brandCode);
                      } else {
                        const [brands] = await connection.query("SELECT id FROM brands WHERE brand_code = ?", [brandCode]);
                        if ((brands as any[]).length > 0) {
                          brandId = (brands as any[])[0].id;
                        } else {
                          const [brandResult] = await connection.query("INSERT INTO brands (brand_code, name, alias) VALUES (?, ?, ?)", [brandCode, brandCode, `${generateAlias(brandCode)}-${Date.now()}`]);
                          brandId = (brandResult as any).insertId;
                          await connection.query("UPDATE brands SET alias = ? WHERE id = ?", [`${generateAlias(brandCode)}-${brandId}`, brandId]);
                        }
                        brandCache.set(brandCode, brandId);
                      }
                    }

                    // Process category
                    let categoryId = currentMapping.fixed_category_id ? Number(currentMapping.fixed_category_id) : null;
                    if (!categoryId && p.category_name) {
                      const catName = p.category_name.toString().trim();
                      if (categoryCache.has(catName)) {
                        categoryId = categoryCache.get(catName);
                      } else {
                        const [categories] = await connection.query("SELECT id FROM product_categories WHERE name = ?", [catName]);
                        if ((categories as any[]).length > 0) {
                          categoryId = (categories as any[])[0].id;
                        } else {
                          const [catResult] = await connection.query("INSERT INTO product_categories (name, alias) VALUES (?, ?)", [catName, `${generateAlias(catName)}-${Date.now()}`]);
                          categoryId = (catResult as any).insertId;
                          await connection.query("UPDATE product_categories SET alias = ? WHERE id = ?", [`${generateAlias(catName)}-${categoryId}`, categoryId]);
                        }
                        categoryCache.set(catName, categoryId);
                      }
                    }

                    // Price parsing
                    const parsePrice = (val: any) => {
                      if (val === undefined || val === null) return 0;
                      const num = typeof val === 'string' ? Number(val.replace(/[^0-9]/g, '')) : Number(val);
                      return isNaN(num) ? 0 : num;
                    };

                    let price = parsePrice(p.price);
                    if (price > 0 && price < 20000) price *= 1000;
                    
                    let costPrice = parsePrice(p.cost_price);
                    if (costPrice > 0 && costPrice < 20000) costPrice *= 1000;
                    
                    let marketPrice = parsePrice(p.market_price);
                    if (marketPrice > 0 && marketPrice < 20000) marketPrice *= 1000;
                    const stock = isNaN(Number(p.stock_quantity)) ? 0 : Number(p.stock_quantity);
                    const isVat = p.is_vat && (p.is_vat.toString().toUpperCase() === 'X' || p.is_vat.toString() === '1') ? 1 : 0;
                    let sizes = p.sizes || '';

                    // Handle sizes range if configured
                    if (currentMapping.sizes_start && currentMapping.sizes_end) {
                      const sizeList: string[] = [];
                      const startCol = XLSX.utils.decode_col(currentMapping.sizes_start);
                      const endCol = XLSX.utils.decode_col(currentMapping.sizes_end);
                      
                      for (let C = startCol; C <= endCol; C++) {
                        const colLetter = XLSX.utils.encode_col(C);
                        const val = row[colLetter];
                        if (val !== undefined && val !== null && val !== "" && (typeof val === 'string' ? val.trim() !== "" : true) && Number(val) > 0) {
                          const headerRow = data[1] || {};
                          const sizeName = headerRow[colLetter] ? String(headerRow[colLetter]).trim() : colLetter;
                          sizeList.push(`Size ${sizeName}: ${val}`);
                        }
                      }
                      sizes = sizeList.join("\n");
                    }

                    // Find existing product for update
                    let existingProduct = null;
                    if (p.product_code) {
                      const [rows] = await connection.query("SELECT * FROM products WHERE product_code = ?", [p.product_code]);
                      if ((rows as any[]).length > 0) existingProduct = (rows as any[])[0];
                    }
                    
                    if (!existingProduct && p.name) {
                      const [rows] = await connection.query("SELECT * FROM products WHERE name = ?", [p.name]);
                      if ((rows as any[]).length > 0) existingProduct = (rows as any[])[0];
                    }

                    if (existingProduct) {
                      const updateFields: string[] = [];
                      const updateValues: any[] = [];
                      
                      if ('name' in p) { updateFields.push("name = ?"); updateValues.push(p.name); }
                      if ('description' in p) { updateFields.push("description = ?"); updateValues.push(p.description || ''); }
                      if ('price' in p) { updateFields.push("price = ?"); updateValues.push(price); }
                      if ('cost_price' in p) { updateFields.push("cost_price = ?"); updateValues.push(costPrice); }
                      if ('market_price' in p) { updateFields.push("market_price = ?"); updateValues.push(marketPrice); }
                      if ('images' in p) { 
                        const imagesJson = p.images ? (p.images.startsWith('[') ? p.images : JSON.stringify([p.images])) : '[]';
                        updateFields.push("images = ?"); 
                        updateValues.push(imagesJson); 
                      }
                      if ('stock_quantity' in p) { updateFields.push("stock_quantity = ?"); updateValues.push(stock); }
                      if (sizes || (currentMapping.sizes_start && currentMapping.sizes_end)) { 
                        updateFields.push("sizes = ?"); 
                        updateValues.push(sizes); 
                      }
                      if (categoryId !== null) { updateFields.push("category_id = ?"); updateValues.push(categoryId); }
                      if (brandId !== null) { updateFields.push("brand_id = ?"); updateValues.push(brandId); }
                      if ('is_vat' in p) { updateFields.push("is_vat = ?"); updateValues.push(isVat); }
                      if (p.warehouse_id !== null) { updateFields.push("warehouse_id = ?"); updateValues.push(p.warehouse_id); }
                      
                      if (updateFields.length > 0) {
                        updateValues.push(existingProduct.id);
                        await connection.query(
                          `UPDATE products SET ${updateFields.join(", ")} WHERE id = ?`,
                          updateValues
                        );
                        updatedCount++;
                      }
                    } else {
                      // Auto-detect sizes for NEW products if not mapped and no range configured
                      if (!sizes && !currentMapping.sizes_start) {
                        const sizeList: string[] = [];
                        const startCol = XLSX.utils.decode_col("L");
                        const endCol = XLSX.utils.decode_col("AA");
                        for (let C = startCol; C <= endCol; C++) {
                          const colLetter = XLSX.utils.encode_col(C);
                          const val = row[colLetter];
                          if (val !== undefined && val !== null && val !== "" && Number(val) > 0) {
                            const headerRow = data[1] || {};
                            const sizeName = headerRow[colLetter] ? String(headerRow[colLetter]).trim() : colLetter;
                            sizeList.push(`Size ${sizeName} - Số lượng: ${val}`);
                          }
                        }
                        sizes = sizeList.join("\n");
                      }

                      const imagesJson = p.images ? (p.images.startsWith('[') ? p.images : JSON.stringify([p.images])) : '[]';
                      const [result] = await connection.query(
                        "INSERT INTO products (product_code, name, alias, description, price, cost_price, market_price, images, stock_quantity, sizes, category_id, brand_id, is_vat, warehouse_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                        [p.product_code || null, p.name, generateAlias(p.name), p.description || '', price, costPrice, marketPrice, imagesJson, stock, sizes, categoryId, brandId, isVat, p.warehouse_id]
                      );
                      const id = (result as any).insertId;
                      const finalAlias = `${generateAlias(p.name)}-${id}`;
                      await connection.query("UPDATE products SET alias = ? WHERE id = ?", [finalAlias, id]);
                      insertedCount++;
                    }
                  }
                  
                  await connection.commit();
                  break; // Success, exit retry loop
                } catch (batchErr: any) {
                  await connection.rollback();
                  if (batchErr.code === 'ER_LOCK_DEADLOCK' && retries > 1) {
                    console.warn(`[GSheet Sync] Deadlock detected, retrying batch (${retries} retries left)...`);
                    retries--;
                    // Reset progress counter for this batch as we are retrying it
                    currentSyncProgress.current -= batch.length;
                    await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1s before retry
                  } else {
                    throw batchErr; // Re-throw if not a deadlock or out of retries
                  }
                }
              }
            }
          }

          await connection.query("UPDATE gsheet_sync_configs SET last_sync = CURRENT_TIMESTAMP WHERE id = ?", [config.id]);
          syncResults.push({ configId: config.id, inserted: insertedCount, updated: updatedCount, success: true });
        } catch (configErr: any) {
          console.error(`[GSheet Sync] Config ${config.id} failed:`, configErr);
          syncResults.push({ configId: config.id, error: configErr.message, success: false });
        }
      }
      currentSyncProgress.status = 'completed';
      currentSyncProgress.message = 'Đồng bộ hoàn tất';
      return syncResults;
    } catch (err: any) {
      console.error("[GSheet Sync] Global error:", err);
      currentSyncProgress.status = 'error';
      currentSyncProgress.message = `Lỗi: ${err.message}`;
      return { error: err.message };
    } finally {
      connection.release();
    }
  };

  // Schedule daily sync at 23:59
  cron.schedule("59 23 * * *", async () => {
    console.log("[Cron] Running daily Google Sheet sync...");
    await syncFromGoogleSheet();
  });

  app.get("/api/auth/google/url", checkRole(['admin', 'editor']), (req, res) => {
    const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || process.env.CLIENT_ID;
    if (!GOOGLE_CLIENT_ID) {
      return res.status(400).json({ error: "GOOGLE_CLIENT_ID chưa được cấu hình trên máy chủ." });
    }
    
    const redirectUri = getRedirectUri(req);
    console.log("[Google OAuth] Auth URL requested. Redirect URI:", redirectUri);
    
    const params = new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'https://www.googleapis.com/auth/spreadsheets',
      access_type: 'offline',
      prompt: 'consent'
    });
    
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    res.json({ url: authUrl });
  });

  app.get("/api/auth/google/callback", async (req: any, res) => {
    const { code, error } = req.query;
    if (error) {
      console.error("[Google OAuth Callback] Error redirect:", error);
      return res.status(400).send(`
        <html>
          <body style="font-family: sans-serif; text-align: center; padding-top: 50px;">
            <p style="color: red; font-size: 18px; font-weight: bold;">Lỗi xác thực Google: ${error}</p>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'OAUTH_AUTH_FAILURE', error: "${error}" }, '*');
                setTimeout(() => window.close(), 3000);
              }
            </script>
          </body>
        </html>
      `);
    }
    
    if (!code) return res.status(400).send("No code provided");
    
    try {
      const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || process.env.CLIENT_ID;
      const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || process.env.CLIENT_SECRET;
      const redirectUri = getRedirectUri(req);
      
      console.log("[Google OAuth Callback] Code exchange with Google using redirectUri:", redirectUri);
      const response = await axios.post('https://oauth2.googleapis.com/token', {
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      });
      
      const { access_token, refresh_token, expires_in } = response.data;
      await saveGoogleOAuthTokens(access_token, refresh_token, expires_in);
      console.log("[Google OAuth Callback] Saved tokens successfully");
      
      res.send(`
        <html>
          <body style="font-family: sans-serif; text-align: center; padding-top: 50px;">
            <h3 style="color: #2e7d32;">Xác thực tài khoản Google thành công!</h3>
            <p>Đang chuẩn bị đóng cửa sổ này...</p>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS' }, '*');
                window.close();
              } else {
                window.location.href = '/';
              }
            </script>
          </body>
        </html>
      `);
    } catch (err: any) {
      console.error("[Google OAuth Callback] Token swap failed:", err.response?.data || err.message);
      res.status(500).send(`
        <html>
          <body style="font-family: sans-serif; text-align: center; padding-top: 50px;">
            <h3 style="color: red;">Lỗi trao đổi mã Code Google:</h3>
            <p>${err.message}</p>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'OAUTH_AUTH_FAILURE', error: "${err.message}" }, '*');
              }
            </script>
          </body>
        </html>
      `);
    }
  });

  app.get("/api/auth/google/status", checkRole(['admin', 'editor']), async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT expires_at, updated_at, refresh_token FROM google_oauth_tokens ORDER BY id DESC LIMIT 1");
      if (!Array.isArray(rows) || rows.length === 0) {
        return res.json({ connected: false });
      }
      const tokenData = rows[0] as any;
      const connected = !!tokenData.refresh_token;
      res.json({
        connected,
        updated_at: tokenData.updated_at,
        expires_at: tokenData.expires_at,
        is_expired: Date.now() > Number(tokenData.expires_at)
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/auth/google/disconnect", checkRole(['admin', 'editor']), async (req, res) => {
    try {
      await pool.query("DELETE FROM google_oauth_tokens");
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/gsheet/sync-progress", checkRole(['admin', 'editor']), (req, res) => {
    res.json(currentSyncProgress);
  });

  app.get("/api/gsheet/preview", checkRole(['admin', 'editor']), async (req, res) => {
    const { url } = req.query;
    if (!url) return res.status(400).json({ error: "URL is required" });

    try {
      const match = (url as string).match(/\/d\/([a-zA-Z0-9-_]+)/);
      if (!match) return res.status(400).json({ error: "Invalid Google Sheets URL" });
      const spreadsheetId = match[1];
      const exportUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=xlsx`;
      
      const accessToken = await getValidAccessToken();
      const headers: any = {};
      if (accessToken) {
        console.log(`[GSheet Preview] Accessing spreadsheet with active Google OAuth token`);
        headers['Authorization'] = `Bearer ${accessToken}`;
      }
      
      const response = await axios.get(exportUrl, { headers, responseType: 'arraybuffer', timeout: 30000 });
      const workbook = XLSX.read(response.data, { type: 'buffer' });
      
      const sheetNames = workbook.SheetNames;
      const results = sheetNames.map(name => {
        const sheet = workbook.Sheets[name];
        if (!sheet['!ref']) return { name, headers: {}, preview: [] };

        // Use header: "A" to get column letters as keys, and range: 0 to start from Row 1
        // Use defval: "" to ensure all columns in the range are present
        const data = XLSX.utils.sheet_to_json(sheet, { header: "A", defval: "", range: 0 }) as any[];
        
        // The first two rows (index 0 and 1) are used for headers
        const row1 = data[0] || {};
        const row2 = data[1] || {};
        const headers: any = {};
        
        // Ensure all columns in the range are represented in headers
        const range = XLSX.utils.decode_range(sheet['!ref']);
        for (let C = range.s.c; C <= range.e.c; ++C) {
          const colLetter = XLSX.utils.encode_col(C);
          const val1 = row1[colLetter] ? String(row1[colLetter]).trim() : "";
          const val2 = row2[colLetter] ? String(row2[colLetter]).trim() : "";
          
          let combinedHeader = "";
          if (val1 && val2) {
            combinedHeader = `${val1} - ${val2}`;
          } else {
            combinedHeader = val1 || val2 || "";
          }
          
          headers[colLetter] = combinedHeader ? `Cột ${colLetter} - ${combinedHeader}` : `Cột ${colLetter}`;
        }

        return {
          name,
          headers,
          preview: data.slice(0, 10)
        };
      });

      res.json({ sheets: results });
    } catch (err: any) {
      console.error("GSheet preview error:", err.message);
      if (err.response?.status === 401 || err.response?.status === 403) {
        return res.status(403).json({ error: "Google Sheet is private. Please share it as 'Anyone with the link can view'." });
      }
      res.status(500).json({ error: "Failed to fetch Google Sheet preview: " + err.message });
    }
  });

  app.get("/api/gsheet/config", checkRole(['admin', 'editor']), async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT * FROM gsheet_sync_configs ORDER BY created_at DESC LIMIT 1");
      res.json((rows as any[])[0] || null);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch config" });
    }
  });

  app.post("/api/gsheet/config", checkRole(['admin', 'editor']), async (req, res) => {
    const { url, mapping, is_active, warehouse_id } = req.body;
    if (!url || !mapping) return res.status(400).json({ error: "URL and mapping are required" });

    try {
      const [existing] = await pool.query("SELECT id FROM gsheet_sync_configs ORDER BY created_at DESC LIMIT 1");
      if ((existing as any[]).length > 0) {
        await pool.query(
          "UPDATE gsheet_sync_configs SET url = ?, mapping = ?, is_active = ?, warehouse_id = ? WHERE id = ?",
          [url, JSON.stringify(mapping), is_active === undefined ? 1 : is_active, warehouse_id || null, (existing as any[])[0].id]
        );
        res.json({ message: "Configuration updated" });
      } else {
        await pool.query(
          "INSERT INTO gsheet_sync_configs (url, mapping, is_active, warehouse_id) VALUES (?, ?, ?, ?)",
          [url, JSON.stringify(mapping), is_active === undefined ? 1 : is_active, warehouse_id || null]
        );
        res.json({ message: "Configuration saved" });
      }
    } catch (err) {
      console.error("Save GSheet config error:", err);
      res.status(500).json({ error: "Failed to save configuration" });
    }
  });

  app.post("/api/gsheet/sync", checkRole(['admin', 'editor']), async (req, res) => {
    try {
      if (currentSyncProgress.status === 'running') {
        return res.status(400).json({ error: "Một tiến trình đồng bộ đang chạy" });
      }
      
      const [config] = await pool.query("SELECT id FROM gsheet_sync_configs ORDER BY created_at DESC LIMIT 1");
      if ((config as any[]).length === 0) return res.status(400).json({ error: "No configuration found" });
      
      // Start sync in background
      syncFromGoogleSheet((config as any[])[0].id).catch(err => {
        console.error("Background sync failed:", err);
      });
      
      res.json({ message: "Sync started" });
    } catch (err) {
      res.status(500).json({ error: "Failed to start sync" });
    }
  });

  // --- Products API ---
  app.get("/api/products", async (req, res) => {
    const { all, category_id, brand_id, search, limit } = req.query;
    try {
      let query = `
        SELECT p.*, c.name as category_name, b.name as brand_name, b.brand_code, b.alias as brand_alias, w.name as warehouse_name
        FROM products p 
        LEFT JOIN product_categories c ON p.category_id = c.id 
        LEFT JOIN brands b ON p.brand_id = b.id
        LEFT JOIN warehouses w ON p.warehouse_id = w.id
      `;
      
      const conditions = [];
      if (all !== 'true') {
        conditions.push("p.is_active = 1");
      }
      if (category_id) {
        conditions.push(`p.category_id = ${pool.escape(category_id)}`);
      }
      if (brand_id) {
        conditions.push(`p.brand_id = ${pool.escape(brand_id)}`);
      }
      if (search) {
        const searchTerm = `%${search}%`;
        conditions.push(`(p.name LIKE ${pool.escape(searchTerm)} OR p.product_code LIKE ${pool.escape(searchTerm)})`);
      }

      if (conditions.length > 0) {
        query += " WHERE " + conditions.join(" AND ");
      }
      
      query += " ORDER BY p.created_at DESC ";

      if (limit) {
        const limitVal = parseInt(limit as string);
        if (!isNaN(limitVal)) {
          query += ` LIMIT ${limitVal}`;
        }
      }
      
      const [rows] = await pool.query(query);
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch products" });
    }
  });

  app.get("/api/products/:id", async (req, res) => {
    const { id } = req.params;
    try {
      // Support both ID and Alias
      let query = `
        SELECT p.*, c.name as category_name, c.alias as category_alias, b.name as brand_name, b.alias as brand_alias, w.name as warehouse_name
        FROM products p 
        LEFT JOIN product_categories c ON p.category_id = c.id 
        LEFT JOIN brands b ON p.brand_id = b.id
        LEFT JOIN warehouses w ON p.warehouse_id = w.id
        WHERE p.id = ?
      `;
      if (isNaN(Number(id))) {
        query = `
          SELECT p.*, c.name as category_name, c.alias as category_alias, b.name as brand_name, b.alias as brand_alias, w.name as warehouse_name
          FROM products p 
          LEFT JOIN product_categories c ON p.category_id = c.id 
          LEFT JOIN brands b ON p.brand_id = b.id
          LEFT JOIN warehouses w ON p.warehouse_id = w.id
          WHERE p.alias = ?
        `;
      }

      const [rows] = await pool.query(query, [id]);
      if ((rows as any[]).length === 0) return res.status(404).json({ error: "Product not found" });
      res.json((rows as any[])[0]);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch product" });
    }
  });

  app.post("/api/products", checkRole(['admin', 'editor']), async (req, res) => {
    const { product_code, name, description, price, cost_price, market_price, images, stock_quantity, category_id, brand_id, warehouse_id, sizes, is_active, is_vat } = req.body;
    try {
      const [result] = await pool.query(
        "INSERT INTO products (product_code, name, alias, description, price, cost_price, market_price, images, stock_quantity, category_id, brand_id, warehouse_id, sizes, is_active, is_vat) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [product_code || null, name, generateAlias(name), description, price || 0, cost_price || 0, market_price || 0, images || '[]', stock_quantity || 0, category_id || null, brand_id || null, warehouse_id || null, sizes || '', is_active === undefined ? 1 : is_active, is_vat || 0]
      );
      const id = (result as any).insertId;
      const finalAlias = `${generateAlias(name)}-${id}`;
      await pool.query("UPDATE products SET alias = ? WHERE id = ?", [finalAlias, id]);
      res.json({ id, product_code, name, alias: finalAlias, description, price, cost_price, market_price, images, stock_quantity, category_id, brand_id, warehouse_id, sizes, is_active, is_vat });
    } catch (err) {
      res.status(500).json({ error: "Failed to create product" });
    }
  });

  app.delete("/api/products/bulk", checkRole(['admin', 'editor']), async (req, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: "Invalid product IDs" });
    }
    const connection = await pool.getConnection();
    try {
      await connection.query("DELETE FROM products WHERE id IN (?)", [ids]);
      res.json({ message: `Successfully deleted ${ids.length} products` });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete products" });
    } finally {
      connection.release();
    }
  });

  app.delete("/api/products/:id", checkRole(['admin', 'editor']), async (req, res) => {
    const { id } = req.params;
    try {
      await pool.query("DELETE FROM products WHERE id = ?", [id]);
      res.json({ message: "Product deleted" });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete product" });
    }
  });

  app.put("/api/products/:id", checkRole(['admin', 'editor']), async (req, res) => {
    const { id } = req.params;
    const { product_code, name, alias: providedAlias, description, price, cost_price, market_price, images, stock_quantity, category_id, brand_id, warehouse_id, sizes, is_active, is_vat } = req.body;
    try {
      const alias = providedAlias || `${generateAlias(name)}-${id}`;
      await pool.query(
        "UPDATE products SET product_code = ?, name = ?, alias = ?, description = ?, price = ?, cost_price = ?, market_price = ?, images = ?, stock_quantity = ?, category_id = ?, brand_id = ?, warehouse_id = ?, sizes = ?, is_active = ?, is_vat = ? WHERE id = ?",
        [product_code || null, name, alias, description, price || 0, cost_price || 0, market_price || 0, images || '[]', stock_quantity || 0, category_id || null, brand_id || null, warehouse_id || null, sizes || '', is_active === undefined ? 1 : is_active, is_vat || 0, id]
      );
      res.json({ id, product_code, name, alias, description, price, cost_price, market_price, images, stock_quantity, category_id, brand_id, warehouse_id, sizes, is_active, is_vat });
    } catch (err) {
      res.status(500).json({ error: "Failed to update product" });
    }
  });

  app.post("/api/products/bulk", checkRole(['admin', 'editor']), async (req, res) => {
    const { products } = req.body;
    if (!Array.isArray(products)) {
      return res.status(400).json({ error: "Invalid products data" });
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const results = [];

      for (const p of products) {
        let brandId = p.brand_id || null;
        if (p.brand_name && !brandId) {
          const [brands] = await connection.query("SELECT id FROM brands WHERE name = ?", [p.brand_name]);
          if ((brands as any[]).length > 0) {
            brandId = (brands as any[])[0].id;
          } else {
            const [brandResult] = await connection.query("INSERT INTO brands (name) VALUES (?)", [p.brand_name]);
            brandId = (brandResult as any).insertId;
          }
        }

        let categoryId = p.category_id || null;
        if (p.category_name && !categoryId) {
          const [categories] = await connection.query("SELECT id FROM product_categories WHERE name = ?", [p.category_name]);
          if ((categories as any[]).length > 0) {
            categoryId = (categories as any[])[0].id;
          } else {
            const [catResult] = await connection.query("INSERT INTO product_categories (name) VALUES (?)", [p.category_name]);
            categoryId = (catResult as any).insertId;
          }
        }

        const [result] = await connection.query(
          "INSERT INTO products (product_code, name, alias, description, price, cost_price, market_price, images, stock_quantity, category_id, brand_id, is_active, is_vat) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
          [p.product_code || null, p.name, generateAlias(p.name), p.description, p.price || 0, p.cost_price || 0, p.market_price || 0, p.images || '[]', p.stock_quantity || 0, categoryId, brandId, 1, p.is_vat || 0]
        );
        const id = (result as any).insertId;
        const finalAlias = `${generateAlias(p.name)}-${id}`;
        await connection.query("UPDATE products SET alias = ? WHERE id = ?", [finalAlias, id]);
        results.push({ id, name: p.name, alias: finalAlias });
      }

      await connection.commit();
      res.json({ message: `Successfully imported ${results.length} products`, results });
    } catch (err) {
      console.error("Bulk import error:", err);
      await connection.rollback();
      res.status(500).json({ error: "Failed to bulk import products" });
    } finally {
      connection.release();
    }
  });

  app.post("/api/products/import-gsheet", checkRole(['admin', 'editor']), async (req, res) => {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: "URL is required" });

    try {
      // Extract spreadsheet ID
      const match = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
      if (!match) return res.status(400).json({ error: "Invalid Google Sheets URL" });
      const spreadsheetId = match[1];
      const exportUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=xlsx`;

      const accessToken = await getValidAccessToken();
      const headers: any = {};
      if (accessToken) {
        console.log(`[Import GSheet] Accessing spreadsheet with active Google OAuth token`);
        headers['Authorization'] = `Bearer ${accessToken}`;
      }

      const response = await axios.get(exportUrl, { headers, responseType: 'arraybuffer' });
      const workbook = XLSX.read(response.data, { type: 'buffer', cellFormula: true });
      
      const allProducts: any[] = [];
      
      // Helper to extract URL from IMAGE formula
      const extractImageUrl = (cell: any) => {
        if (!cell) return null;
        const val = cell.v || cell.w;
        if (typeof val === 'string' && (val.trim().startsWith('http') || val.trim().startsWith('//'))) return val.trim();
        if (cell.f && cell.f.includes('IMAGE')) {
          const match = cell.f.match(/IMAGE\("([^"]+)"/i) || cell.f.match(/IMAGE\('([^']+)'/i);
          return match ? match[1] : null;
        }
        return null;
      };
      
      // Process "Giày-dép sẵn"
      const shoeSheet = workbook.Sheets["Giày-dép sẵn"];
      if (shoeSheet) {
        const data = XLSX.utils.sheet_to_json(shoeSheet, { header: "A" }) as any[];
        const headers = data[1]; // Row 2 has headers
        data.slice(2).forEach((row, idx) => {
          if (row.D && (row.G || row.E)) {
            const sizes: string[] = [];
            const sizeCols = ['M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', 'AA'];
            sizeCols.forEach((col) => {
              const val = row[col];
              const header = headers[col];
              if (val !== undefined && val !== null && val !== '' && Number(val) > 0) {
                sizes.push(`${header?.toString().replace(/\n/g, ' ') || col}: ${val}`);
              }
            });

            let price = 0;
            if (row.G) price = typeof row.G === 'string' ? Number(row.G.replace(/[^0-9]/g, '')) : Number(row.G);
            else if (row.E) price = typeof row.E === 'string' ? Number(row.E.replace(/[^0-9]/g, '')) : Number(row.E);
            
            if (price > 0 && price < 20000) price *= 1000;

            let costPrice = 0;
            if (row.H) costPrice = typeof row.H === 'string' ? Number(row.H.replace(/[^0-9]/g, '')) : Number(row.H);
            if (costPrice > 0 && costPrice < 20000) costPrice *= 1000;

            let imageUrl = null;
            const imageCell = shoeSheet[`F${idx + 3}`]; // Row 3 is first data row (slice(2))
            imageUrl = extractImageUrl(imageCell);
            
            // Fallback to row.F if it's a string URL
            if (!imageUrl && typeof row.F === 'string' && (row.F.startsWith('http') || row.F.startsWith('//'))) {
              imageUrl = row.F;
            }

            const productData: any = {
              product_code: row.C || null,
              name: row.D,
              category_name: 'Giày dép'
            };
            if (row.B) productData.brand_name = row.B;
            if (sizes.length > 0) productData.description = `Chi tiết size:\n${sizes.join('\n')}`;
            if (price > 0) productData.price = price;
            if (costPrice > 0) productData.cost_price = costPrice;
            if (row.K !== undefined) productData.stock_quantity = Number(row.K);
            if (imageUrl) productData.images = JSON.stringify([imageUrl]);
            if (row.I !== undefined) productData.is_vat = row.I ? 1 : 0;

            allProducts.push(productData);
          }
        });
      }

      // Process "Áo-quần-balo-nón sẵn"
      const apparelSheet = workbook.Sheets["Áo-quần-balo-nón sẵn"];
      if (apparelSheet) {
        const data = XLSX.utils.sheet_to_json(apparelSheet, { header: "A" }) as any[];
        const headers = data[1]; // Row 2 has headers
        data.slice(2).forEach((row, idx) => {
          if (row.D && (row.G || row.E)) {
            const sizes: string[] = [];
            const sizeCols = ['L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', 'AA'];
            sizeCols.forEach((col) => {
              const val = row[col];
              const header = headers[col];
              if (val !== undefined && val !== null && val !== '' && Number(val) > 0) {
                sizes.push(`${header?.toString().replace(/\n/g, ' ') || col}: ${val}`);
              }
            });

            let price = 0;
            if (row.G) price = typeof row.G === 'string' ? Number(row.G.replace(/[^0-9]/g, '')) : Number(row.G);
            else if (row.E) price = typeof row.E === 'string' ? Number(row.E.replace(/[^0-9]/g, '')) : Number(row.E);
            
            if (price > 0 && price < 20000) price *= 1000;

            let costPrice = 0;
            if (row.H) costPrice = typeof row.H === 'string' ? Number(row.H.replace(/[^0-9]/g, '')) : Number(row.H);
            if (costPrice > 0 && costPrice < 20000) costPrice *= 1000;

            let imageUrl = null;
            const imageCell = apparelSheet[`F${idx + 3}`];
            imageUrl = extractImageUrl(imageCell);
            
            if (!imageUrl && typeof row.F === 'string' && (row.F.startsWith('http') || row.F.startsWith('//'))) {
              imageUrl = row.F;
            }

            const productData: any = {
              product_code: row.C || null,
              name: row.D,
              category_name: 'Áo quần - Balo - Nón'
            };
            if (row.B) productData.brand_name = row.B;
            if (sizes.length > 0) productData.description = `Chi tiết size:\n${sizes.join('\n')}`;
            if (price > 0) productData.price = price;
            if (costPrice > 0) productData.cost_price = costPrice;
            if (row.K !== undefined) productData.stock_quantity = Number(row.K);
            if (imageUrl) productData.images = JSON.stringify([imageUrl]);
            if (row.I !== undefined) productData.is_vat = row.I ? 1 : 0;

            allProducts.push(productData);
          }
        });
      }

      if (allProducts.length === 0) return res.status(400).json({ error: "No valid product data found" });

      // Reuse bulk import logic
      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();
        const results = [];
        
        // Cache for brands and categories to reduce queries
        const brandCache = new Map();
        const categoryCache = new Map();

        for (const p of allProducts) {
          let brandId = null;
          if (p.brand_name) {
            const brandCode = p.brand_name.trim();
            if (brandCache.has(brandCode)) {
              brandId = brandCache.get(brandCode);
            } else {
              const [brands] = await connection.query("SELECT id FROM brands WHERE brand_code = ?", [brandCode]);
              if ((brands as any[]).length > 0) {
                brandId = (brands as any[])[0].id;
              } else {
                const [brandResult] = await connection.query("INSERT INTO brands (brand_code, name, alias) VALUES (?, ?, ?)", [brandCode, brandCode, `${generateAlias(brandCode)}-${Date.now()}`]);
                brandId = (brandResult as any).insertId;
                // Update alias with ID for consistency
                const finalBrandAlias = `${generateAlias(brandCode)}-${brandId}`;
                await connection.query("UPDATE brands SET alias = ? WHERE id = ?", [finalBrandAlias, brandId]);
              }
              brandCache.set(brandCode, brandId);
            }
          }
          
          let categoryId = null;
          if (p.category_name) {
            const catName = p.category_name.trim();
            if (categoryCache.has(catName)) {
              categoryId = categoryCache.get(catName);
            } else {
              const [categories] = await connection.query("SELECT id FROM product_categories WHERE name = ?", [catName]);
              if ((categories as any[]).length > 0) {
                categoryId = (categories as any[])[0].id;
              } else {
                const [catResult] = await connection.query("INSERT INTO product_categories (name, alias) VALUES (?, ?)", [catName, `${generateAlias(catName)}-${Date.now()}`]);
                categoryId = (catResult as any).insertId;
                const finalCatAlias = `${generateAlias(catName)}-${categoryId}`;
                await connection.query("UPDATE product_categories SET alias = ? WHERE id = ?", [finalCatAlias, categoryId]);
              }
              categoryCache.set(catName, categoryId);
            }
          }
          
          // Check for existing product
          let existingProduct = null;
          if (p.product_code) {
            const [existing] = await connection.query("SELECT id FROM products WHERE product_code = ?", [p.product_code]);
            if ((existing as any[]).length > 0) existingProduct = (existing as any[])[0];
          } else if (p.name) {
            const [existing] = await connection.query("SELECT id FROM products WHERE name = ?", [p.name]);
            if ((existing as any[]).length > 0) existingProduct = (existing as any[])[0];
          }

          if (existingProduct) {
            const productId = existingProduct.id;
            
            const updateFields = [];
            const updateValues = [];
            
            if (p.name) { updateFields.push("name = ?"); updateValues.push(p.name); }
            if (p.description) { updateFields.push("description = ?"); updateValues.push(p.description); }
            if (p.price) { updateFields.push("price = ?"); updateValues.push(p.price); }
            if (p.cost_price) { updateFields.push("cost_price = ?"); updateValues.push(p.cost_price); }
            if (p.images) { updateFields.push("images = ?"); updateValues.push(p.images); }
            if (p.stock_quantity !== undefined) { updateFields.push("stock_quantity = ?"); updateValues.push(p.stock_quantity); }
            if (p.is_vat !== undefined) { updateFields.push("is_vat = ?"); updateValues.push(p.is_vat); }
            if (brandId !== null) { updateFields.push("brand_id = ?"); updateValues.push(brandId); }
            if (categoryId !== null) { updateFields.push("category_id = ?"); updateValues.push(categoryId); }
            
            updateFields.push("is_active = 1");
            
            if (updateFields.length > 0) {
              updateValues.push(productId);
              await connection.query(
                `UPDATE products SET ${updateFields.join(', ')} WHERE id = ?`,
                updateValues
              );
            }
            results.push({ id: productId, name: p.name, action: 'updated' });
          } else {
            const [result] = await connection.query(
              "INSERT INTO products (product_code, name, alias, description, price, cost_price, market_price, images, stock_quantity, category_id, brand_id, is_active, is_vat) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
              [p.product_code || null, p.name, generateAlias(p.name), p.description, p.price || 0, p.cost_price || 0, 0, p.images || '[]', p.stock_quantity || 0, categoryId, brandId, 1, p.is_vat || 0]
            );
            const id = (result as any).insertId;
            const finalAlias = `${generateAlias(p.name)}-${id}`;
            await connection.query("UPDATE products SET alias = ? WHERE id = ?", [finalAlias, id]);
            results.push({ id, name: p.name, alias: finalAlias, action: 'inserted' });
          }
        }
        await connection.commit();
        res.json({ message: `Successfully imported ${results.length} products from Google Sheets`, results });
      } catch (err) {
        if (connection) {
          try {
            await connection.rollback();
          } catch (rollbackErr) {
            // Ignore rollback error if connection is already closed
            console.error("Rollback failed (connection might be closed):", rollbackErr.message);
          }
        }
        throw err;
      } finally {
        if (connection) connection.release();
      }
    } catch (err) {
      console.error("Google Sheets import error:", err);
      res.status(500).json({ error: "Failed to import from Google Sheets. Ensure the sheet is shared with 'Anyone with the link can view'." });
    }
  });

  // --- Inventory API ---
  app.post("/api/inventory", async (req, res) => {
    const { product_id, type, quantity, note } = req.body;
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Log the movement
      await connection.query(
        "INSERT INTO inventory_logs (product_id, type, quantity, note) VALUES (?, ?, ?, ?)",
        [product_id, type, quantity, note]
      );

      // Update product stock
      const updateQuery = type === 'in' 
        ? "UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?"
        : "UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?";
      
      await connection.query(updateQuery, [quantity, product_id]);

      await connection.commit();
      res.json({ success: true });
    } catch (err) {
      await connection.rollback();
      res.status(500).json({ error: "Failed to update inventory" });
    } finally {
      connection.release();
    }
  });

  app.get("/api/inventory/:product_id", async (req, res) => {
    const { product_id } = req.params;
    try {
      const [rows] = await pool.query(
        "SELECT * FROM inventory_logs WHERE product_id = ? ORDER BY created_at DESC",
        [product_id]
      );
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch inventory logs" });
    }
  });

  // --- Customer Orders API ---
  app.post("/api/customer-orders", async (req, res) => {
    const { 
      user_id, customer_name, customer_email, customer_phone, customer_address, total_amount, payment_method, items,
      is_vat_requested, vat_company_name, vat_tax_code, vat_address
    } = req.body;
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [orderResult] = await connection.query(
        "INSERT INTO customer_orders (user_id, customer_name, customer_email, customer_phone, customer_address, total_amount, payment_method, is_vat_requested, vat_company_name, vat_tax_code, vat_address) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [
          user_id || null, customer_name, customer_email, customer_phone, customer_address, total_amount, payment_method || 'cod',
          is_vat_requested ? 1 : 0, vat_company_name || null, vat_tax_code || null, vat_address || null
        ]
      );
      const orderId = (orderResult as any).insertId;

      for (const item of items) {
        await connection.query(
          "INSERT INTO customer_order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)",
          [orderId, item.product_id, item.quantity, item.price]
        );
        
        // Update stock
        await connection.query(
          "UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?",
          [item.quantity, item.product_id]
        );
        
        // Log inventory
        await connection.query(
          "INSERT INTO inventory_logs (product_id, type, quantity, note) VALUES (?, 'out', ?, ?)",
          [item.product_id, item.quantity, `Order #${orderId}`]
        );
      }

      await connection.commit();
      res.json({ id: orderId, message: "Order placed successfully" });
    } catch (err) {
      await connection.rollback();
      console.error('Order error:', err);
      res.status(500).json({ error: "Failed to place order" });
    } finally {
      connection.release();
    }
  });

  app.get("/api/customer-orders", checkRole(['admin', 'editor']), async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT * FROM customer_orders ORDER BY created_at DESC");
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch orders" });
    }
  });

  app.get("/api/customer-orders/:id", async (req, res) => {
    const { id } = req.params;
    try {
      const [orderRows] = await pool.query("SELECT * FROM customer_orders WHERE id = ?", [id]);
      if ((orderRows as any[]).length === 0) return res.status(404).json({ error: "Order not found" });
      
      const [itemRows] = await pool.query(`
        SELECT oi.*, p.name as product_name, p.images
        FROM customer_order_items oi
        JOIN products p ON oi.product_id = p.id
        WHERE oi.order_id = ?
      `, [id]);
      
      res.json({ ... (orderRows as any[])[0], items: itemRows });
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch order details" });
    }
  });

  app.patch("/api/customer-orders/:id/status", checkRole(['admin', 'editor']), async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    try {
      await pool.query("UPDATE customer_orders SET status = ? WHERE id = ?", [status, id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Failed to update order status" });
    }
  });

  // Post Categories
  app.get("/api/post-categories", async (req, res) => {
    try {
      const [rows] = await pool.query(`
        SELECT p1.*, p2.name AS parent_name 
        FROM post_categories p1 
        LEFT JOIN post_categories p2 ON p1.parent_id = p2.id 
        ORDER BY p1.id DESC
      `);
      res.json(rows);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to fetch post categories" });
    }
  });

  app.get("/api/post-categories/:id", async (req, res) => {
    const { id } = req.params;
    try {
      const [rows] = await pool.query("SELECT * FROM post_categories WHERE id = ?", [id]);
      const cat = (rows as any[])[0];
      if (!cat) return res.status(404).json({ error: "Post category not found" });
      res.json(cat);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch post category" });
    }
  });

  app.post("/api/post-categories", checkRole(['admin', 'editor']), async (req, res) => {
    const { name, description, parent_id } = req.body;
    try {
      const alias = generateAlias(name);
      const parentIdValue = parent_id ? Number(parent_id) : null;
      const [result] = await pool.query(
        "INSERT INTO post_categories (name, alias, description, parent_id) VALUES (?, ?, ?, ?)",
        [name, alias, description || null, parentIdValue]
      );
      const id = (result as any).insertId;
      const finalAlias = `${alias}-${id}`;
      await pool.query("UPDATE post_categories SET alias = ? WHERE id = ?", [finalAlias, id]);
      res.json({ id, name, alias: finalAlias, description, parent_id: parentIdValue });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to create post category" });
    }
  });

  app.put("/api/post-categories/:id", checkRole(['admin', 'editor']), async (req, res) => {
    const { id } = req.params;
    const { name, description, parent_id } = req.body;
    try {
      const alias = `${generateAlias(name)}-${id}`;
      const parentIdValue = parent_id ? Number(parent_id) : null;

      if (parentIdValue === Number(id)) {
        return res.status(400).json({ error: "Danh mục cha không thể là chính nó" });
      }

      await pool.query(
        "UPDATE post_categories SET name = ?, alias = ?, description = ?, parent_id = ? WHERE id = ?" ,
        [name, alias, description || null, parentIdValue, id]
      );
      res.json({ id, name, alias, description, parent_id: parentIdValue });
    } catch (err) {
      res.status(500).json({ error: "Failed to update post category" });
    }
  });

  app.delete("/api/post-categories/:id", checkRole(['admin', 'editor']), async (req, res) => {
    const { id } = req.params;
    try {
      // First, set subcategories' parent_id to NULL
      await pool.query("UPDATE post_categories SET parent_id = NULL WHERE parent_id = ?", [id]);
      // Second, set posts of this category to null category
      await pool.query("UPDATE posts SET category_id = NULL WHERE category_id = ?", [id]);
      await pool.query("DELETE FROM post_categories WHERE id = ?", [id]);
      res.json({ success: true, message: "Post category deleted successfully" });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete post category" });
    }
  });

  // Posts
  app.get("/api/posts", async (req, res) => {
    try {
      const [rows] = await pool.query(`
        SELECT p.*, pc.name as category_name, pc.alias as category_alias 
        FROM posts p
        LEFT JOIN post_categories pc ON p.category_id = pc.id
        ORDER BY p.created_at DESC
      `);
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch posts" });
    }
  });

  app.get("/api/posts/:id", async (req, res) => {
    const { id } = req.params;
    try {
      let query = `
        SELECT p.*, pc.name as category_name, pc.alias as category_alias 
        FROM posts p
        LEFT JOIN post_categories pc ON p.category_id = pc.id
        WHERE p.id = ?
      `;
      if (isNaN(Number(id))) {
        query = `
          SELECT p.*, pc.name as category_name, pc.alias as category_alias 
          FROM posts p
          LEFT JOIN post_categories pc ON p.category_id = pc.id
          WHERE p.alias = ?
        `;
      }
      const [rows] = await pool.query(query, [id]);
      const post = (rows as any[])[0];
      if (!post) return res.status(404).json({ error: "Post not found" });
      res.json(post);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch post" });
    }
  });

  app.post("/api/posts", checkRole(['admin', 'editor']), async (req, res) => {
    const { title, content, thumbnail, author, category_id } = req.body;
    try {
      const [result] = await pool.query(
        "INSERT INTO posts (title, alias, content, thumbnail, author, category_id) VALUES (?, ?, ?, ?, ?, ?)",
        [title, generateAlias(title), content, thumbnail || null, author || 'Admin', category_id || null]
      );
      const id = (result as any).insertId;
      const finalAlias = `${generateAlias(title)}-${id}`;
      await pool.query("UPDATE posts SET alias = ? WHERE id = ?", [finalAlias, id]);
      res.json({ id, title, alias: finalAlias, content, author, category_id });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to create post" });
    }
  });

  app.put("/api/posts/:id", checkRole(['admin', 'editor']), async (req, res) => {
    const { id } = req.params;
    const { title, content, thumbnail, author, category_id } = req.body;
    try {
      const alias = `${generateAlias(title)}-${id}`;
      await pool.query(
        "UPDATE posts SET title = ?, alias = ?, content = ?, thumbnail = ?, author = ?, category_id = ? WHERE id = ?",
        [title, alias, content, thumbnail || null, author || 'Admin', category_id || null, id]
      );
      res.json({ id, title, alias, content, thumbnail, author, category_id });
    } catch (err) {
      res.status(500).json({ error: "Failed to update post" });
    }
  });

  app.delete("/api/posts/:id", checkRole(['admin', 'editor']), async (req, res) => {
    const { id } = req.params;
    try {
      await pool.query("DELETE FROM posts WHERE id = ?", [id]);
      res.json({ success: true, message: "Post deleted successfully" });
    } catch (err) {
      res.status(505).json({ error: "Failed to delete post" });
    }
  });

  // --- Static Pages API (WordPress-like Pages) ---
  app.get("/api/pages", async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT * FROM static_pages ORDER BY created_at DESC");
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch static pages" });
    }
  });

  app.get("/api/pages/:id", async (req, res) => {
    const { id } = req.params;
    try {
      let query = "SELECT * FROM static_pages WHERE id = ?";
      if (isNaN(Number(id))) {
        query = "SELECT * FROM static_pages WHERE alias = ?";
      }
      const [rows] = await pool.query(query, [id]);
      const page = (rows as any[])[0];
      if (!page) return res.status(404).json({ error: "Page not found" });
      res.json(page);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch static page" });
    }
  });

  app.post("/api/pages", checkRole(['admin', 'editor']), async (req, res) => {
    const { title, content, thumbnail, author, status } = req.body;
    try {
      const initialAlias = generateAlias(title);
      const [result] = await pool.query(
        "INSERT INTO static_pages (title, alias, content, thumbnail, author, status) VALUES (?, ?, ?, ?, ?, ?)",
        [title, initialAlias, content, thumbnail || null, author || 'Admin', status || 'publish']
      );
      const id = (result as any).insertId;
      const finalAlias = `${initialAlias}-${id}`;
      await pool.query("UPDATE static_pages SET alias = ? WHERE id = ?", [finalAlias, id]);
      res.json({ id, title, alias: finalAlias, content, thumbnail, author, status });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to create static page" });
    }
  });

  app.put("/api/pages/:id", checkRole(['admin', 'editor']), async (req, res) => {
    const { id } = req.params;
    const { title, content, thumbnail, author, status, alias } = req.body;
    try {
      const cleanAlias = alias ? generateAlias(alias) : `${generateAlias(title)}-${id}`;
      await pool.query(
        "UPDATE static_pages SET title = ?, alias = ?, content = ?, thumbnail = ?, author = ?, status = ? WHERE id = ?",
        [title, cleanAlias, content, thumbnail || null, author || 'Admin', status || 'publish', id]
      );
      res.json({ id, title, alias: cleanAlias, content, thumbnail, author, status });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to update static page" });
    }
  });

  app.delete("/api/pages/:id", checkRole(['admin', 'editor']), async (req, res) => {
    const { id } = req.params;
    try {
      await pool.query("DELETE FROM static_pages WHERE id = ?", [id]);
      res.json({ success: true, message: "Static page deleted successfully" });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete static page" });
    }
  });

  // --- Custom Themes API (Multi-interface Management) ---
  app.get("/api/themes", async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT * FROM website_themes ORDER BY id ASC");
      res.json(rows);
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: "Failed to fetch themes" });
    }
  });

  app.get("/api/themes/active", async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT * FROM website_themes WHERE is_active = 1 LIMIT 1");
      if ((rows as any[]).length > 0) {
        return res.json((rows as any[])[0]);
      }
      const [allRows] = await pool.query("SELECT * FROM website_themes LIMIT 1");
      if ((allRows as any[]).length > 0) {
        return res.json((allRows as any[])[0]);
      }
      res.json({
        id: 1,
        name: "Default Theme",
        primary_color: "#4f46e5",
        secondary_color: "#0f172a",
        background_color: "#f8fafc",
        font_sans: "Inter",
        layout_style: "modern",
        banner_style: "carousel",
        categories_style: "bento",
        announcement: "Chào mừng đến với Yuu Shop! Ship hàng quốc tế.",
        footer_text: "© 2026 Yuu Shop",
        logo_url: ""
      });
    } catch (err: any) {
      console.error(err);
      res.json({
        id: 1,
        name: "Default Theme",
        primary_color: "#4f46e5",
        secondary_color: "#0f172a",
        background_color: "#f8fafc",
        font_sans: "Inter",
        layout_style: "modern",
        banner_style: "carousel",
        categories_style: "bento",
        announcement: "Chào mừng đến với Yuu Shop!",
        footer_text: "© 2026 Yuu Shop",
        logo_url: ""
      });
    }
  });

  app.post("/api/themes", checkRole(['admin']), async (req, res) => {
    const { name, primary_color, secondary_color, background_color, font_sans, layout_style, banner_style, categories_style, announcement, footer_text, logo_url } = req.body;
    try {
      const [result] = await pool.query(`
        INSERT INTO website_themes 
        (name, is_active, primary_color, secondary_color, background_color, font_sans, layout_style, banner_style, categories_style, announcement, footer_text, logo_url) 
        VALUES (?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        name, primary_color || '#4f46e5', secondary_color || '#0f172a', background_color || '#f8fafc',
        font_sans || 'Inter', layout_style || 'modern', banner_style || 'carousel', categories_style || 'bento',
        announcement || '', footer_text || '', logo_url || ''
      ]);
      const id = (result as any).insertId;
      res.json({ success: true, id, message: "Theme created successfully" });
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: "Failed to create theme: " + err.message });
    }
  });

  app.put("/api/themes/:id", checkRole(['admin']), async (req, res) => {
    const { id } = req.params;
    const { 
      name, primary_color, secondary_color, background_color, font_sans, 
      layout_style, banner_style, categories_style, announcement, footer_text, logo_url,
      menu_items_json, banner_image_url, banner_title, banner_subtitle, 
      banner_button_text, banner_button_link, custom_css, header_layout, 
      footer_layout, sidebar_layout, sidebar_widgets_json, accessibility_options_json,
      body_text_color, shop_grid_columns, store_name, store_description, footer_socials_json
    } = req.body;
    try {
      await pool.query(`
        UPDATE website_themes 
        SET name = ?, primary_color = ?, secondary_color = ?, background_color = ?, font_sans = ?, 
            layout_style = ?, banner_style = ?, categories_style = ?, announcement = ?, footer_text = ?, logo_url = ?,
            menu_items_json = ?, banner_image_url = ?, banner_title = ?, banner_subtitle = ?, 
            banner_button_text = ?, banner_button_link = ?, custom_css = ?, header_layout = ?, 
            footer_layout = ?, sidebar_layout = ?, sidebar_widgets_json = ?, accessibility_options_json = ?,
            body_text_color = ?, shop_grid_columns = ?, store_name = ?, store_description = ?, footer_socials_json = ?
        WHERE id = ?
      `, [
        name, primary_color, secondary_color, background_color, font_sans, 
        layout_style, banner_style, categories_style, announcement, footer_text, logo_url,
        menu_items_json, banner_image_url, banner_title, banner_subtitle, 
        banner_button_text, banner_button_link, custom_css, header_layout, 
        footer_layout, sidebar_layout, sidebar_widgets_json, accessibility_options_json,
        body_text_color, shop_grid_columns, store_name, store_description, footer_socials_json,
        id
      ]);
      res.json({ success: true, message: "Theme updated successfully" });
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: "Failed to update theme: " + err.message });
    }
  });

  app.post("/api/themes/:id/activate", checkRole(['admin']), async (req, res) => {
    const { id } = req.params;
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      await connection.query("UPDATE website_themes SET is_active = 0");
      await connection.query("UPDATE website_themes SET is_active = 1 WHERE id = ?", [id]);
      await connection.commit();
      res.json({ success: true, message: "Theme activated successfully" });
    } catch (err: any) {
      await connection.rollback();
      console.error(err);
      res.status(500).json({ error: "Failed to activate theme" });
    } finally {
      connection.release();
    }
  });

  app.delete("/api/themes/:id", checkRole(['admin']), async (req, res) => {
    const { id } = req.params;
    try {
      const [rows] = await pool.query("SELECT is_active FROM website_themes WHERE id = ?", [id]);
      if ((rows as any[]).length > 0 && (rows as any[])[0].is_active === 1) {
        return res.status(400).json({ error: "Không thể xóa giao diện đang kích hoạt. Hãy chọn kích hoạt giao diện khác trước!" });
      }
      await pool.query("DELETE FROM website_themes WHERE id = ?", [id]);
      res.json({ success: true, message: "Theme deleted successfully" });
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ error: "Failed to delete theme" });
    }
  });

  // --- Database Management API ---
  app.get("/api/db/schema", async (req, res) => {
    try {
      const tables = [
        "users", "orders", "posts", "customer_groups", "customers", 
        "products", "inventory_logs", "fb_accounts", "fb_pages", "system_settings", "post_categories", "static_pages"
      ];
      const schema: any = {};

      for (const table of tables) {
        const [columns] = await pool.query(`SHOW COLUMNS FROM ${table}`);
        schema[table] = columns;
      }

      res.json(schema);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch database schema" });
    }
  });

  app.get("/api/db/export", async (req, res) => {
    try {
      const tables = [
        "users", "customer_groups", "post_categories", "products", "customers", 
        "orders", "posts", "inventory_logs", "fb_accounts", "fb_pages", "system_settings"
      ];
      const data: any = {};

      for (const table of tables) {
        const [rows] = await pool.query(`SELECT * FROM ${table}`);
        data[table] = rows;
      }

      res.json(data);
    } catch (err) {
      res.status(500).json({ error: "Failed to export database" });
    }
  });

  app.get("/api/db/export-sql", async (req, res) => {
    try {
      const tables = [
        "users", "customer_groups", "post_categories", "products", "customers", 
        "orders", "posts", "inventory_logs", "fb_accounts", "fb_pages", "system_settings"
      ];
      let sqlDump = "-- YuuShop Database Export\n";
      sqlDump += `-- Date: ${new Date().toISOString()}\n\n`;
      sqlDump += "SET FOREIGN_KEY_CHECKS = 0;\n\n";

      for (const table of tables) {
        // Get Create Table
        const [createTable]: any = await pool.query(`SHOW CREATE TABLE ${table}`);
        sqlDump += `${createTable[0]['Create Table']};\n\n`;

        // Get Data
        const [rows]: any = await pool.query(`SELECT * FROM ${table}`);
        if (rows.length > 0) {
          const columns = Object.keys(rows[0]).map(c => `\`${c}\``).join(", ");
          sqlDump += `INSERT INTO \`${table}\` (${columns}) VALUES\n`;
          
          const values = rows.map((row: any) => {
            const rowValues = Object.values(row).map(val => {
              if (val === null) return "NULL";
              if (typeof val === "string") return `'${val.replace(/'/g, "''")}'`;
              if (val instanceof Date) return `'${val.toISOString().slice(0, 19).replace('T', ' ')}'`;
              return val;
            });
            return `(${rowValues.join(", ")})`;
          }).join(",\n");
          
          sqlDump += `${values};\n\n`;
        }
      }

      sqlDump += "SET FOREIGN_KEY_CHECKS = 1;\n";
      
      res.setHeader('Content-Type', 'text/plain');
      res.send(sqlDump);
    } catch (err) {
      console.error("SQL Export error:", err);
      res.status(500).json({ error: "Failed to export SQL" });
    }
  });

  // --- Code Packaging for Hostinger Deployment ---
  app.get("/api/admin/package-code", checkRole(['admin']), async (req, res) => {
    try {
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename=yuushop-source.zip');

      const archive = archiver('zip', {
        zlib: { level: 9 } // Maximum compression
      });

      archive.on('warning', (err) => {
        if (err.code === 'ENOENT') {
          console.warn('Archiver warning:', err);
        } else {
          throw err;
        }
      });

      archive.on('error', (err) => {
        console.error('Archiver error:', err);
        if (!res.headersSent) {
          res.status(500).end();
        }
      });

      archive.pipe(res);

      // Add 'src' directory
      const srcDir = path.join(process.cwd(), 'src');
      if (fs.existsSync(srcDir)) {
        archive.directory(srcDir, 'src');
      }

      // Add 'public' directory if exists
      const publicDir = path.join(process.cwd(), 'public');
      if (fs.existsSync(publicDir)) {
        archive.directory(publicDir, 'public');
      }

      // Individual project root files to bundle
      const filesToInclude = [
        'server.ts',
        'package.json',
        'tsconfig.json',
        'vite.config.ts',
        'index.html',
        '.env.example',
        '.gitignore',
        'README_HD_HOSTINGER.md'
      ];

      for (const file of filesToInclude) {
        const filePath = path.join(process.cwd(), file);
        if (fs.existsSync(filePath)) {
          archive.file(filePath, { name: file });
        }
      }

      await archive.finalize();
    } catch (err: any) {
      console.error("Packaging errors:", err);
      if (!res.headersSent) {
        res.status(500).json({ error: "Packaging failed: " + err.message });
      }
    }
  });

  app.get("/api/db/export-schema-sql", async (req, res) => {
    try {
      const tables = [
        "users", "customer_groups", "post_categories", "products", "customers", 
        "orders", "posts", "inventory_logs", "fb_accounts", "fb_pages", "system_settings"
      ];
      let sqlDump = "-- YuuShop Database Schema Export\n";
      sqlDump += `-- Date: ${new Date().toISOString()}\n\n`;
      sqlDump += "SET FOREIGN_KEY_CHECKS = 0;\n\n";

      for (const table of tables) {
        const [createTable]: any = await pool.query(`SHOW CREATE TABLE ${table}`);
        sqlDump += `${createTable[0]['Create Table']};\n\n`;
      }

      sqlDump += "SET FOREIGN_KEY_CHECKS = 1;\n";
      
      res.setHeader('Content-Type', 'text/plain');
      res.send(sqlDump);
    } catch (err) {
      console.error("SQL Schema Export error:", err);
      res.status(500).json({ error: "Failed to export SQL schema" });
    }
  });

  app.post("/api/db/import-sql", async (req, res) => {
    const { sql } = req.body;
    if (!sql) return res.status(400).json({ error: "No SQL provided" });

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      await connection.query("SET FOREIGN_KEY_CHECKS = 0");

      // Split SQL into individual statements
      // This is a naive split, but works for basic dumps
      const statements = sql
        .split(/;\s*$/m)
        .map((s: string) => s.trim())
        .filter((s: string) => s.length > 0);

      for (const statement of statements) {
        await connection.query(statement);
      }

      await connection.query("SET FOREIGN_KEY_CHECKS = 1");
      await connection.commit();
      res.json({ success: true, message: "SQL imported successfully" });
    } catch (err: any) {
      await connection.query("SET FOREIGN_KEY_CHECKS = 1");
      await connection.rollback();
      console.error("SQL Import error:", err);
      res.status(500).json({ error: `Failed to import SQL: ${err.message}` });
    } finally {
      connection.release();
    }
  });

  app.post("/api/db/import-csv", async (req, res) => {
    const { table, data } = req.body;
    if (!table || !data || !Array.isArray(data)) {
      return res.status(400).json({ error: "Invalid request data" });
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      
      // For simplicity, we'll just handle 'products' for now
      if (table === 'products') {
        for (const row of data) {
          await connection.query(
            "INSERT INTO products (name, category, price, stock, unit) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE category=VALUES(category), price=VALUES(price), stock=VALUES(stock), unit=VALUES(unit)",
            [row.name, row.category, row.price, row.stock, row.unit]
          );
        }
      }

      await connection.commit();
      res.json({ success: true });
    } catch (err) {
      await connection.rollback();
      console.error("CSV Import error:", err);
      res.status(500).json({ error: "Failed to import CSV data" });
    } finally {
      connection.release();
    }
  });

  app.post("/api/db/import", async (req, res) => {
    const data = req.body;
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      await connection.query("SET FOREIGN_KEY_CHECKS = 0");

      const tables = [
        "users", "customer_groups", "post_categories", "products", "customers", 
        "orders", "posts", "inventory_logs", "fb_accounts", "fb_pages", "system_settings"
      ];

      for (const table of tables) {
        if (data[table] && Array.isArray(data[table])) {
          // Clear existing data
          await connection.query(`DELETE FROM ${table}`);
          
          if (data[table].length > 0) {
            const columns = Object.keys(data[table][0]);
            const values = data[table].map((row: any) => columns.map(col => row[col]));
            
            const placeholders = columns.map(() => "?").join(", ");
            const query = `INSERT INTO ${table} (${columns.join(", ")}) VALUES ?`;
            
            await connection.query(query, [values]);
          }
        }
      }

      await connection.query("SET FOREIGN_KEY_CHECKS = 1");
      await connection.commit();
      res.json({ success: true, message: "Database imported successfully" });
    } catch (err) {
      await connection.query("SET FOREIGN_KEY_CHECKS = 1");
      await connection.rollback();
      console.error("Import error:", err);
      res.status(500).json({ error: "Failed to import database" });
    } finally {
      connection.release();
    }
  });

  // --- Database Configuration API ---
  app.get("/api/db/config", checkRole(['admin']), (req, res) => {
    res.json(dbConfig);
  });

  app.post("/api/db/test-connection", checkRole(['admin']), async (req, res) => {
    const testConfig = req.body;
    const testPool = mysql.createPool({
      ...testConfig,
      connectionLimit: 1,
      connectTimeout: 5000
    });
    
    try {
      const conn = await testPool.getConnection();
      await conn.ping();
      conn.release();
      await testPool.end();
      res.json({ success: true, message: "Kết nối thành công!" });
    } catch (err: any) {
      await testPool.end();
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post("/api/db/update-config", checkRole(['admin']), async (req, res) => {
    const newConfig = req.body;
    try {
      // Test the new config first
      const testPool = mysql.createPool({
        ...newConfig,
        connectionLimit: 1,
        connectTimeout: 5000
      });
      const conn = await testPool.getConnection();
      await conn.ping();
      conn.release();
      await testPool.end();

      // If test passes, update current pool
      const oldPool = pool;
      dbConfig = { ...newConfig };
      pool = createResilientPool(dbConfig);
      
      // Try to close old pool gracefully
      oldPool.end().catch(err => console.error("Error closing old pool:", err));
      
      res.json({ success: true, message: "Cập nhật cấu hình thành công cho phiên làm việc hiện tại!" });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post("/api/db/reset-config", async (req, res) => {
    try {
      dbConfig = {
        host: process.env.MYSQL_HOST || process.env.DB_HOST || "145.79.28.39",
        port: parseInt(process.env.MYSQL_PORT || process.env.DB_PORT || "3306"),
        user: process.env.MYSQL_USER || process.env.DB_USER || "u776033371_yuushop_admin",
        password: process.env.MYSQL_PASSWORD || process.env.DB_PASS || "Kamoza89#",
        database: process.env.MYSQL_DATABASE || process.env.DB_NAME || "u776033371_yuushop",
        connectTimeout: 10000,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        enableKeepAlive: true,
        keepAliveInitialDelay: 10000
      };
      const oldPool = pool;
      pool = createResilientPool(dbConfig);
      oldPool.end().catch(err => console.error("Error closing old pool:", err));
      res.json({ success: true, message: "Đã khôi phục cấu hình mặc định từ hệ thống!" });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post("/api/proxy-image", async (req, res) => {
    const { imageUrl } = req.body;
    try {
      if (!imageUrl) return res.status(400).json({ error: "No image URL provided" });
      const response = await fetchImage(imageUrl);
      const base64Data = Buffer.from(response.data, 'binary').toString('base64');
      const mimeType = response.headers['content-type'] || "image/jpeg";
      res.json({ data: base64Data, mimeType });
    } catch (err: any) {
      console.error("Proxy Image Error:", err);
      res.status(500).json({ error: "Failed to fetch image: " + err.message });
    }
  });

  app.all("/api/image-proxy", async (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return res.status(405).send("Method Not Allowed");
    }

    const { url } = req.query;
    if (!url || typeof url !== 'string') return res.status(400).send("No URL provided");
    
    try {
      const response = await fetchImage(url, req.method as 'GET' | 'HEAD');
      const contentType = response.headers['content-type'];
      
      // Basic validation that it's an image
      if (!contentType || !contentType.startsWith('image/')) {
        console.warn(`Proxy rejected non-image content type: ${contentType} for URL: ${url}`);
        return res.status(400).send("URL is not a valid image");
      }

      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      
      if (req.method === 'HEAD') {
        return res.status(200).end();
      }

      res.send(Buffer.from(response.data));
    } catch (err: any) {
      // Fallback for yuushopvn.com images that might be in /uploads instead of /images/products
      if (err.response?.status === 404 && url.includes('yuushopvn.com/images/products/')) {
        const fallbackUrl = url.replace('yuushopvn.com/images/products/', 'yuushopvn.com/uploads/');
        console.log(`[Proxy] 404 for ${url}, trying fallback: ${fallbackUrl}`);
        try {
          const fallbackResponse = await fetchImage(fallbackUrl, req.method as 'GET' | 'HEAD');
          const contentType = fallbackResponse.headers['content-type'];
          if (contentType && contentType.startsWith('image/')) {
            res.setHeader('Content-Type', contentType);
            res.setHeader('Cache-Control', 'public, max-age=86400');
            if (req.method === 'HEAD') return res.status(200).end();
            return res.send(Buffer.from(fallbackResponse.data));
          }
        } catch (fallbackErr) {
          // Ignore fallback error and continue to original error handling
        }
      }

      // Log DNS and 404 errors as warnings to reduce noise
      if (err.code === 'ENOTFOUND' || err.response?.status === 404) {
        console.warn(`Image Proxy ${req.method} Warning for URL: ${url} - ${err.message}`);
      } else {
        console.error(`Image Proxy ${req.method} Error for URL:`, url, "Error:", err.message);
      }
      
      if (err.response) {
        return res.status(err.response.status).send(`Failed to fetch image: ${err.message}`);
      }
      res.status(500).send("Failed to proxy image: " + err.message);
    }
  });

  app.post("/api/scrape-products", async (req, res) => {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: "Missing URL" });

    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
      });
      const html = response.data;
      const $ = cheerio.load(html);
      const products: any[] = [];

      if (url.includes("stanley1913.com")) {
        // Stanley1913 specific selectors
        $(".product-card, .product-item, .grid-view-item").each((i, el) => {
          const title = $(el).find(".product-card__title, .product-item__title, .grid-view-item__title, h3").first().text().trim();
          const priceText = $(el).find(".price-item--sale, .product-item__price, .price, .grid-view-item__meta").first().text().trim();
          const image = $(el).find("img").first().attr("src") || $(el).find("img").first().attr("data-src") || $(el).find("img").first().attr("srcset")?.split(" ")[0];
          
          if (title) {
            products.push({
              name: title,
              price: priceText.replace(/[^0-9.]/g, ""),
              originalPrice: priceText,
              image: image ? (image.startsWith("http") ? image : (image.startsWith("//") ? `https:${image}` : `https://www.stanley1913.com${image}`)) : null,
              url: $(el).find("a").first().attr("href") ? ( $(el).find("a").first().attr("href")?.startsWith("http") ? $(el).find("a").first().attr("href") : `https://www.stanley1913.com${$(el).find("a").first().attr("href")}` ) : url
            });
          }
        });
      } else {
        // Generic selectors (very basic)
        $("div[class*='product'], li[class*='product'], article[class*='product']").each((i, el) => {
          const title = $(el).find("h1, h2, h3, h4, [class*='title'], [class*='name']").first().text().trim();
          const price = $(el).find("[class*='price']").first().text().trim();
          const image = $(el).find("img").first().attr("src") || $(el).find("img").first().attr("data-src");
          
          if (title && price) {
            products.push({
              name: title,
              price: price.replace(/[^0-9.]/g, ""),
              originalPrice: price,
              image: image ? (image.startsWith("http") ? image : (image.startsWith("//") ? `https:${image}` : image)) : null
            });
          }
        });
      }

      res.json({ products: products.filter(p => p.name && p.price) });
    } catch (err: any) {
      console.error("Scraping error:", err.message);
      res.status(500).json({ error: "Failed to scrape products: " + err.message });
    }
  });

  // robots.txt
  app.get('/robots.txt', (req, res) => {
    res.type('text/plain');
    res.send('User-agent: *\nAllow: /\nSitemap: /sitemap.xml');
  });

  // sitemap.xml
  app.get('/sitemap.xml', async (req, res) => {
    try {
      const connection = await pool.getConnection();
      const [products] = await connection.query('SELECT alias, updated_at FROM products WHERE is_active = 1');
      const [posts] = await connection.query('SELECT alias, created_at FROM posts');
      connection.release();

      const baseUrl = `${req.protocol}://${req.get('host')}`;
      let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
      xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
      
      // Home
      xml += `  <url><loc>${baseUrl}/</loc><priority>1.0</priority></url>\n`;
      
      // Products
      (products as any[]).forEach(p => {
        xml += `  <url><loc>${baseUrl}/product/${p.alias}</loc><lastmod>${new Date(p.updated_at).toISOString()}</lastmod><priority>0.8</priority></url>\n`;
      });

      // Posts
      (posts as any[]).forEach(p => {
        xml += `  <url><loc>${baseUrl}/posts/${p.alias}</loc><lastmod>${new Date(p.created_at).toISOString()}</lastmod><priority>0.6</priority></url>\n`;
      });

      xml += '</urlset>';
      res.type('application/xml');
      res.send(xml);
    } catch (err) {
      console.error('Sitemap error:', err);
      res.status(500).send('Error generating sitemap');
    }
  });

  // API 404 Handler - Must be before Vite/Static middleware
  app.all('/api/*', (req, res) => {
    console.warn(`[404] API route not found: ${req.method} ${req.url}`);
    res.status(404).json({ error: `API route not found: ${req.method} ${req.url}` });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", async (req, res) => {
      const distPath = path.join(__dirname, "dist");
      const indexPath = path.join(distPath, "index.html");
      
      try {
        let html = fs.readFileSync(indexPath, 'utf8');
        
        // Dynamic Meta Tags Injection
        if (req.path.startsWith('/product/')) {
          const alias = req.path.split('/')[2];
          const connection = await pool.getConnection();
          const [rows] = await connection.query('SELECT name, description, images FROM products WHERE alias = ?', [alias]);
          connection.release();
          
          if ((rows as any[]).length > 0) {
            const product = (rows as any[])[0];
            const images = JSON.parse(product.images || '[]');
            const imageUrl = images.length > 0 ? images[0] : '';
            
            const meta = `
              <title>${product.name} | Yuu Shop</title>
              <meta name="description" content="${product.description?.substring(0, 160).replace(/<[^>]*>/g, '')}">
              <meta property="og:title" content="${product.name}">
              <meta property="og:description" content="${product.description?.substring(0, 160).replace(/<[^>]*>/g, '')}">
              <meta property="og:image" content="${imageUrl}">
              <meta property="og:type" content="product">
            `;
            html = html.replace('</head>', `${meta}</head>`);
          }
        } else if (req.path.startsWith('/posts/')) {
          const alias = req.path.split('/')[2];
          const connection = await pool.getConnection();
          const [rows] = await connection.query('SELECT title, content, thumbnail FROM posts WHERE alias = ?', [alias]);
          connection.release();
          
          if ((rows as any[]).length > 0) {
            const post = (rows as any[])[0];
            const meta = `
              <title>${post.title} | Yuu Shop</title>
              <meta name="description" content="${post.content?.substring(0, 160).replace(/<[^>]*>/g, '')}">
              <meta property="og:title" content="${post.title}">
              <meta property="og:description" content="${post.content?.substring(0, 160).replace(/<[^>]*>/g, '')}">
              <meta property="og:image" content="${post.thumbnail}">
              <meta property="og:type" content="article">
            `;
            html = html.replace('</head>', `${meta}</head>`);
          }
        }
        
        res.send(html);
      } catch (err) {
        res.sendFile(indexPath);
      }
    });
  }

  // Global Error Handler (Must be after all routes)
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err && 'body' in err) {
      return res.status(400).json({ error: "Dữ liệu không hợp lệ" });
    }
    if (err.type === 'entity.too.large') {
      return res.status(413).json({ error: "Kích thước hình ảnh quá lớn. Vui lòng chọn ảnh nhỏ hơn 10MB." });
    }
    console.error("Global Error:", err);
    res.status(500).json({ error: "Lỗi hệ thống: " + (err.message || "Unknown error") });
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();

import axios from 'axios';
import * as XLSX from 'xlsx';

async function checkSheet() {
  const url = 'https://docs.google.com/spreadsheets/d/1uSfZPCQ6GeFqXX09GTnUKnCIl8nIGESn1Y2yiDFAqA4/export?format=xlsx';
  try {
    const response = await axios.get(url, { responseType: 'arraybuffer' });
    const workbook = XLSX.read(response.data, { type: 'buffer' });
    console.log('Sheet Names:', workbook.SheetNames);
    
    workbook.SheetNames.forEach(name => {
      const sheet = workbook.Sheets[name];
      const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });
      console.log(`--- Sheet: ${name} ---`);
      console.log('First 5 rows:', data.slice(0, 5));
    });
  } catch (err) {
    console.error('Error reading sheet:', err.message);
  }
}

checkSheet();

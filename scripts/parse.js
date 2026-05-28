const fs = require('fs');

const text = fs.readFileSync('matches.txt', 'utf-8').split('\n').map(l => l.trim()).filter(l => l.length > 0);

const phases = [
  'Grupo A', 'Grupo B', 'Grupo C', 'Grupo D', 'Grupo E', 'Grupo F',
  'Grupo G', 'Grupo H', 'Grupo I', 'Grupo J', 'Grupo K', 'Grupo L',
  'Ronda de 32', 'Octavos de final', 'Cuartos de final', 'Semifinales',
  'Partido por el tercer puesto', 'Final'
];

let matches = [];
let i = 0;
while (i < text.length) {
  let line = text[i];
  if (line.startsWith('Grupo G (World)')) line = 'Grupo G'; // Fix typo in text
  
  const phaseMatch = phases.find(p => line.startsWith(p));
  if (phaseMatch) {
    const phaseOrGroup = line;
    const home = text[i + 1];
    const away = text[i + 2];
    const dateStr = text[i + 3]; // e.g. "jue, 11 de jun"
    const timeStr = text[i + 4]; // e.g. "21:00"
    
    // Parse date
    const monthMap = { 'jun': '06', 'jul': '07' };
    const parts = dateStr.split(' '); // "jue,", "11", "de", "jun"
    const dayMatch = dateStr.match(/\d+/);
    let day = dayMatch ? dayMatch[0].padStart(2, '0') : '01';
    let month = dateStr.includes('jun') ? '06' : '07';
    
    const isoDate = `2026-${month}-${day}T${timeStr.padStart(5, '0')}:00Z`;
    
    matches.push({
      phaseRaw: phaseOrGroup,
      home,
      away,
      isoDate
    });
    i += 5;
  } else {
    i++;
  }
}

fs.writeFileSync('parsed_matches.json', JSON.stringify(matches, null, 2));
console.log(`Parsed ${matches.length} matches.`);

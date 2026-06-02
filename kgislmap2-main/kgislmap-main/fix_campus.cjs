const fs = require('fs');
const dbLocs = JSON.parse(fs.readFileSync('c:/wayfinder backend/db_locations.json', 'utf8'));
let campusDataStr = fs.readFileSync('./src/components/CampusMap/campusData.js', 'utf8');

const landmarksStr = campusDataStr.match(/export const landmarks = (\[[\s\S]*?\]);/)[1];
const landmarks = eval(landmarksStr);

landmarks.forEach(lm => {
  const dbMatch = dbLocs.find(db => db.name === lm.name);
  if (dbMatch) {
    lm.id = dbMatch.id;
  } else {
    lm.id = String(lm.id);
  }
});

const newLandmarksStr = 'export const landmarks = ' + JSON.stringify(landmarks, null, 2) + ';';

campusDataStr = campusDataStr.replace(/export const landmarks = \[[\s\S]*?\];/, newLandmarksStr);
fs.writeFileSync('./src/components/CampusMap/campusData.js', campusDataStr);
console.log('Fixed campusData.js');

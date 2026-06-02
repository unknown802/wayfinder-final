// Coordinate System: SVG pixel coordinates [x, y]
// ViewBox: 0 0 855 1079 (matches campus map image dimensions)

export const landmarks = [
  { number: 1, id: "1380403a-f162-4a2f-a042-42575ec617ca", name: "Main Entrance Gate", position: [ 430, 920 ], entryNode: "M_Gate", category: "entry", description: "Primary entry/exit from Thudiyalur–Saravanampatti Road" },
  { number: 3, id: "5fad446f-c26c-4cfb-aaf2-6c00e5c1bb97", name: "KGISL", position: [ 448, 795 ], entryNode: "M_KGISL", category: "academic", description: "Main KGISL institution building" },
  { number: 4, id: "6436efbe-48be-48fe-bbf2-83081c464578", name: "KGISL Parking", position: [ 306, 472 ], entryNode: "W_KGISL_Park", category: "facility", description: "Multiple parking zones across campus" },
  { number: 6, id: "801b1661-0122-41a6-9e13-6e9bf2c17514", name: "IT Tower", position: [ 362, 645 ], entryNode: "W_IT_Tower", category: "academic", description: "IT department tower building" },
  { number: 7, id: "e7b67eac-5539-427e-b94d-cd324f2ea834", name: "Kite Cafeteria", position: [ 415, 625 ], entryNode: "M_IT_Tower", category: "facility", description: "Student cafeteria and food court" },
  { number: 10, id: "7983feac-1bae-4412-a469-276ab3bf8e65", name: "GSS", position: [ 600, 510 ], entryNode: "E_Facilities", category: "facility", description: "General support services" },
  { number: 11, id: "b9570a6b-c868-4c16-9ea5-38ae66678e50", name: "Health Science", position: [ 645, 302 ], entryNode: "EP_Health", category: "medical", description: "Health sciences department" },
  { number: 12, id: "673cfaac-de06-4537-af80-ecece181b173", name: "Nursing College", position: [ 714, 575 ], entryNode: "EP_Nursing", category: "academic", description: "Nursing college building with garden" },
  { number: 13, id: "b53b3929-522d-400e-8697-ede3cfbe4cf4", name: "Nursing Hostel", position: [ 525, 297 ], entryNode: "N_Nursing", category: "hostel", description: "Hostel for nursing college students" },
  { number: 15, id: "edada0be-6236-4e75-954f-68c018fd3974", name: "Open Auditorium", position: [ 200, 458 ], entryNode: "W_Auditorium", category: "facility", description: "Open-air auditorium for events" },
  { number: 16, id: "d2f4a867-31da-40a9-b263-929421787d91", name: "Facilities Building", position: [ 555, 458 ], entryNode: "M_Facilities", category: "facility", description: "Central facilities and support building" },
  { number: 18, id: "e2686a51-29fc-44ad-8871-e96b258aabaf", name: "Pump Room", position: [ 495, 638 ], entryNode: "M_KiteAcad", category: "facility", description: "Water pump station" },
  { number: 19, id: "4cb899c1-4fdc-4c97-899c-3978f8aedc15", name: "STP Area", position: [ 175, 258 ], entryNode: "W_Hostel", category: "facility", description: "Sewage treatment plant" },
  { number: 21, id: "cda41037-5e72-4618-aad9-ff8ba425add5", name: "Parking Shed", position: [ 278, 102 ], entryNode: "M_Top", category: "facility", description: "Covered parking shed (upper campus)" },
  { number: 22, id: "a8fb5c26-c455-48ac-9895-cffc43b19b3f", name: "Ground", position: [ 313, 222 ], entryNode: "M_Top", category: "facility", description: "Sports ground / open ground area" },
  { number: 27, id: "cc19ea64-3244-43e7-b7aa-d398e1ce357c", name: "Transformer", position: [ 548, 778 ], entryNode: "EP_Garden", category: "facility", description: "Electrical transformer and power supply" },
  { number: 28, id: "b9d01e16-b532-42b8-8bd0-c65eb3b1da68", name: "Guest House", position: [ 328, 745 ], entryNode: "W_Ladies", category: "facility", description: "Guest accommodation" },
  { number: 29, id: "a1c7e535-43f8-4f58-bf4a-3bafd1e75a34", name: "Ladies Hostel", position: [ 328, 800 ], entryNode: "W_Ladies", category: "hostel", description: "Ladies hostel block" },
  { number: 30, id: "ebbef96e-a7d4-410d-baea-129d0fcab742", name: "Dining Hall", position: [ 305, 858 ], entryNode: "W_Dining", category: "facility", description: "Main student dining hall" },
  { number: 31, id: "b3f1fc7e-caf0-43f2-92d9-3ba3be2c94a4", name: "Kitchen", position: [ 358, 858 ], entryNode: "W_Dining", category: "facility", description: "Campus kitchen facility" },
  { number: 32, id: "d9b2fa27-c332-47c4-ab3e-821e190070f6", name: "Main Drinking Water Tank", position: [ 568, 752 ], entryNode: "EP_Garden", category: "facility", description: "Primary campus water supply tank" },
  { number: 33, id: "080a3cea-22fd-4ba0-9ca4-25c2af07a9d2", name: "EB Room", position: [ 722, 595 ], entryNode: "EP_Facilities", category: "facility", description: "Electricity board room" },
  { number: 34, id: "00a02c94-1e36-463b-95dd-0b47a94fef36", name: "Space for KG Design", position: [ 548, 838 ], entryNode: "EP_Garden", category: "facility", description: "Reserved space for KG design project" },
  { number: 35, id: "b4084697-3f39-4049-b4c5-8899687bc0cb", name: "Admin Block", position: [ 520, 800 ], entryNode: "M_KGISL", category: "admin", description: "Administrative Block" },
  { number: 36, id: "95212181-ee19-4a20-997e-7cd129d75dd5", name: "Rain Water Harvesting Tank", position: [ 568, 770 ], entryNode: "EP_Garden", category: "facility", description: "Rain water harvesting infrastructure" },
  { number: 37, id: "cf44259e-65ad-419f-ba05-0205ad66a98f", name: "FSL", position: [ 600, 800 ], entryNode: "EP_Garden", category: "facility", description: "FSL Building" },
  { number: 38, id: "1ad30ae7-4458-4c71-b453-d9831083dfeb", name: "Kite Academic Block & Lab", position: [ 430, 860 ], entryNode: "M_KiteAcad", category: "academic", description: "Kite Academic Block" },
  { number: 39, id: "1ce5ef37-3ea4-44e5-bafc-8e0085ba9000", name: "Canteen", position: [ 560, 240 ], entryNode: "N_Health", category: "facility", description: "Canteen" },
  { number: 40, id: "2ccb40dd-fc18-472d-b1e5-da83f02cb7b7", name: "Boys Hostel (NMH)", position: [ 520, 520 ], entryNode: "E_Facilities", category: "hostel", description: "Boys Hostel NMH" },
  { number: 41, id: "2d41af0f-2bc7-49f7-8dab-f5bc2dd19252", name: "IT Tower 2 Parking", position: [ 420, 1020 ], entryNode: "M_Gate", category: "facility", description: "IT Tower 2 Parking" },
  { number: 42, id: "395ba1f6-1fa5-45ec-9329-aadf3a9d751f", name: "Kite Gym & Volleyball", position: [ 640, 860 ], entryNode: "EP_Garden", category: "facility", description: "Kite Gym" },
  { number: 43, id: "58ca0d0c-8b22-48d0-80d4-926f2158564b", name: "Kite Lab", position: [ 650, 850 ], entryNode: "EP_Garden", category: "academic", description: "Kite Lab" },
  { number: 44, id: "6e181574-8228-406e-93a9-d30cad70da47", name: "Parking Area", position: [ 500, 700 ], entryNode: "M_KiteAcad", category: "facility", description: "Parking Area" },
  { number: 45, id: "76fb6923-a112-4ce7-92c0-bd81bdbac108", name: "Gate 1", position: [ 540, 1000 ], entryNode: "EP_Bottom", category: "entry", description: "Gate 1" },
  { number: 46, id: "9cb8eee6-0559-4488-84e3-d98559312c8f", name: "Volleyball Court", position: [ 650, 840 ], entryNode: "EP_Garden", category: "facility", description: "Volleyball Court" },
  { number: 47, id: "cd2a7ab3-3ee4-4a28-8167-9afa4bdd73cf", name: "Garden", position: [ 780, 660 ], entryNode: "EP_Garden", category: "facility", description: "Garden" },
  { number: 48, id: "1af1199c-66a8-4ab9-af6e-b850e08200f1", name: "Power House", position: [ 600, 980 ], entryNode: "EP_Bottom", category: "facility", description: "Power House" },
  { number: 49, id: "2cd2cd44-687b-41be-a447-cdce7221c332", name: "Gate 4", position: [ 780, 260 ], entryNode: "EP_Health", category: "entry", description: "Gate 4" },
  { number: 50, id: "af29e26d-200e-484a-b10d-b554dbfb2f7a", name: "Gate 3", position: [ 760, 620 ], entryNode: "EP_Facilities", category: "entry", description: "Gate 3" },
  { number: 51, id: "b80c8625-0bc6-452f-8905-b9214887b208", name: "Gate 5", position: [ 540, 980 ], entryNode: "EP_Bottom", category: "entry", description: "Gate 5" },
  { number: 52, id: "b823c945-944d-4c1b-afe3-703a491821b8", name: "Gate 2", position: [ 760, 980 ], entryNode: "EP_Bottom", category: "entry", description: "Gate 2" },
  { number: 53, id: "f53d5a72-3cb2-46c4-9351-ecdceb79a7db", name: "KG College Of Arts And Science", position: [ 420, 820 ], entryNode: "M_KGISL", category: "academic", description: "KG College Of Arts And Science" },
  { number: 54, id: "faf7a885-2cba-4ec3-971b-857bb1f1e53f", name: "IT Parking", position: [ 420, 980 ], entryNode: "M_Gate", category: "facility", description: "IT Parking" },
  { number: 55, id: "fda2a29e-3ae1-4e1f-a3b8-1d3efe9db29b", name: "IT Tower GSS", position: [ 420, 980 ], entryNode: "M_Gate", category: "facility", description: "IT Tower GSS" },
  { number: 56, id: "ff3bd9a7-7d81-45b7-80af-165755f33517", name: "Gas Room", position: [ 720, 850 ], entryNode: "EP_Garden", category: "facility", description: "Gas Room" }
];

export const roadNodes = [
  // M-Spine (Main Central Road N-S)
  { id: 'M_Gate', position: [430, 960] },
  { id: 'M_KGISL', position: [430, 800] },
  { id: 'M_KiteAcad', position: [430, 680] },
  { id: 'M_IT_Tower', position: [430, 620] },
  { id: 'M_Facilities', position: [430, 550] },
  { id: 'M_Hostel', position: [430, 440] },
  { id: 'M_Top', position: [430, 240] },
  
  // EP-Spine (East Perimeter Road N-S)
  { id: 'EP_Bottom', position: [650, 960] },
  { id: 'EP_Garden', position: [650, 780] },
  { id: 'EP_Facilities', position: [650, 550] },
  { id: 'EP_Nursing', position: [650, 480] },
  { id: 'EP_Health', position: [650, 340] },
  
  // West Branches
  { id: 'W_Dining', position: [320, 840] },
  { id: 'W_Ladies', position: [320, 780] },
  { id: 'W_IT_Tower', position: [360, 620] },
  { id: 'W_KGISL_Park', position: [315, 510] },
  { id: 'W_Auditorium', position: [217, 505] },
  { id: 'W_Hostel', position: [320, 440] },
  
  // East Connectors
  { id: 'E_Facilities', position: [550, 550] },
  
  // North Connectors
  { id: 'N_Nursing', position: [540, 380] },
  { id: 'N_Health', position: [540, 240] }
];

export const roadEdges = [
];

export const categoryColors = {
  academic: "#1D3557",
  hostel: "#457B9D",
  facility: "#F4A261",
  admin: "#E63946",
  medical: "#2A9D8F",
  entry: "#16a34a"
};

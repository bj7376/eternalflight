/* Eternal Flight: the words and places that several parts of the site need. */
export const STATIONS=[
 {n:'Ikh Nart',c:'Mongolia',sp:'Cinereous vultures',season:'Breeding, March to September',at:[45.7,108.7],note:'Steppe and rocky outcrops where young vultures fledge. Many of them fly south to Korea for the winter.'},
 {n:'Monfragüe',c:'Spain',sp:'Cinereous and griffon vultures',season:'All year',at:[39.85,-6],note:'River gorges and cork-oak hills with large colonies of both species.'},
 {n:'Chitwan',c:'Nepal',sp:'White-rumped vultures',season:'All year',at:[27.5,84.4],note:'Grassland where feeding sites run by local people helped vultures recover after a cattle drug had killed most of them.'},
 {n:'Cheorwon',c:'South Korea',sp:'Cinereous vultures',season:'Winter, November to March',at:[38.2,127.3],note:'Farmland near the border. Young vultures from Mongolia spend the winter here.'},
 {n:'Goseong',c:'South Korea',sp:'Cinereous vultures',season:'Winter, November to March',at:[34.97,128.32],note:'Fields on the south coast, at the far end of the flyway.'},
 {n:'Seosan',c:'South Korea',sp:'Cinereous vultures',season:'Winter, November to March',at:[36.78,126.45],note:'Reclaimed farmland by Cheonsu Bay, on the west coast.'}];
window.efStations=STATIONS;

/* the nearest city is guessed from the clock of the computer. Nobody is located */
export const CITY={'Asia/Seoul':['Seoul',37.57,126.98],'Asia/Tokyo':['Tokyo',35.68,139.76],'Asia/Shanghai':['Shanghai',31.23,121.47],'Asia/Hong_Kong':['Hong Kong',22.32,114.17],'Asia/Taipei':['Taipei',25.03,121.57],'Asia/Ulaanbaatar':['Ulaanbaatar',47.92,106.92],'Asia/Kathmandu':['Kathmandu',27.72,85.32],'Asia/Kolkata':['Delhi',28.61,77.21],'Asia/Singapore':['Singapore',1.35,103.82],'Asia/Bangkok':['Bangkok',13.76,100.5],
 'Europe/Tallinn':['Tallinn',59.44,24.75],'Europe/Helsinki':['Helsinki',60.17,24.94],'Europe/Riga':['Riga',56.95,24.11],'Europe/Vilnius':['Vilnius',54.69,25.28],'Europe/Stockholm':['Stockholm',59.33,18.07],'Europe/Oslo':['Oslo',59.91,10.75],'Europe/Copenhagen':['Copenhagen',55.68,12.57],'Europe/Warsaw':['Warsaw',52.23,21.01],'Europe/Kyiv':['Kyiv',50.45,30.52],'Europe/Berlin':['Berlin',52.52,13.4],'Europe/Amsterdam':['Amsterdam',52.37,4.9],'Europe/Brussels':['Brussels',50.85,4.35],'Europe/Paris':['Paris',48.86,2.35],'Europe/London':['London',51.51,-.13],'Europe/Dublin':['Dublin',53.35,-6.26],'Europe/Zurich':['Zurich',47.38,8.54],'Europe/Vienna':['Vienna',48.21,16.37],'Europe/Prague':['Prague',50.08,14.44],'Europe/Rome':['Rome',41.9,12.5],'Europe/Madrid':['Madrid',40.42,-3.7],'Europe/Lisbon':['Lisbon',38.72,-9.14],'Europe/Athens':['Athens',37.98,23.73],'Europe/Istanbul':['Istanbul',41.01,28.98],
 'Africa/Cairo':['Cairo',30.04,31.24],'Africa/Lagos':['Lagos',6.52,3.38],'Africa/Nairobi':['Nairobi',-1.29,36.82],'Africa/Johannesburg':['Johannesburg',-26.2,28.05],
 'America/New_York':['New York',40.71,-74.01],'America/Toronto':['Toronto',43.65,-79.38],'America/Chicago':['Chicago',41.88,-87.63],'America/Mexico_City':['Mexico City',19.43,-99.13],'America/Los_Angeles':['Los Angeles',34.05,-118.24],'America/Sao_Paulo':['São Paulo',-23.55,-46.63],'America/Argentina/Buenos_Aires':['Buenos Aires',-34.6,-58.38],'Australia/Sydney':['Sydney',-33.87,151.21],'Pacific/Auckland':['Auckland',-36.85,174.76]};
const OLD={'Europe/Kiev':'Europe/Kyiv','Asia/Calcutta':'Asia/Kolkata','Asia/Katmandu':'Asia/Kathmandu','America/Buenos_Aires':'America/Argentina/Buenos_Aires'};
export const guess=()=>{const z=Intl.DateTimeFormat().resolvedOptions().timeZone,k=OLD[z]||z;return CITY[k]?k:'Europe/Tallinn'};
const NAMES=['Harbour Lane Clinic','Northfield Day Clinic','Linden Rooms','Ashgrove Clinic','Fairwind Clinic','The Quiet Arm','Small Mark Clinic','Kite Street Clinic'];
export const clinicIn=k=>{let h=0;for(const c of k)h=(h*31+c.charCodeAt(0))>>>0;return NAMES[h%NAMES.length]};

/* what could be in you. wait: how many days the visit moves */
export const ASK=[
 {q:'Have you taken an anti-inflammatory painkiller in the last 14 days?',why:'Some of them, diclofenac and ketoprofen among them, can kill a vulture that eats them.',wait:14,hold:'It needs 14 days to leave your body.'},
 {q:'Have you taken antibiotics in the last 30 days?',why:'Nothing left over from your medicine should reach a bird.',wait:30,hold:'They need 30 days to leave your body.'},
 {q:'Do you shoot with lead, or work with it?',why:'Even a little lead harms a vulture badly.',wait:7,hold:'We would test your blood first.'},
 {q:'Are you 18 or older?',why:'Only adults can agree to this.',yes:true,wait:0,hold:'A real clinic would stop here. This one is a story, so you may go on.'}];
export const AGREE=['The bird will not know it is eating me.','Once I have been eaten, none of me can be given back.','My cells may go on growing after I die.','I am doing this for the bird.'];

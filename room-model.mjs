// Original names and independent room IDs. Annexes are separate chat scopes.
export const MAIN_ROOMS=[
{id:'plaza',name:'CENTRAL PLAZA',jp:'中央広場',c:'#79efcd',track:1},
{id:'room1',name:'JOY ATRIUM',jp:'歓喜の広間',c:'#62b6fd',track:1},
{id:'room2',name:'NOCTURNE HALL',jp:'夜想の広間',c:'#b8e585',track:2},
{id:'room3',name:'QUIET CHAMBER',jp:'静寂の間',c:'#e9ae79',track:3},
{id:'room4',name:'CLOUD DECK',jp:'天空デッキ',c:'#dcb9f9',track:4},
{id:'room5',name:'KOI GARDEN',jp:'鯉の庭',c:'#f2e178',track:5},
{id:'room6',name:'EARTH VIEW',jp:'地球展望室',c:'#80e7ee',track:6}
];
const extra=[
['room1a','SUNBEAT','陽光と色彩の間','#f7b776','pop'],
['room1b','COCOA LOUNGE','ココア・ラウンジ','#e0ad8e','cocoa'],
['room2a','UMBRA','影の間','#bb8cb2','umbra'],
['room2b','AFTERLIGHT STUDIO','光彩スタジオ','#f6c17d','stage'],
['room3a','PORTRAIT STUDY','肖像書斎','#adccab','portrait'],
['room3b','CONCEPT GALLERY','思索ギャラリー','#c7a3dd','concept'],
['room4a','AIRBRIDGE','空中回廊','#addef4','sky'],
['room4b','CIRCUIT LAB','電脳工房','#7ce2da','tech'],
['room5a','BAMBOO COURT','竹の庭','#a6d794','bamboo'],
['room5b','TWILIGHT PAVILION','夕景の庵','#dfaa9c','twilight'],
['room6a','FESTIVAL FORUM','祝祭の広間','#f4c877','festival'],
['room6b','STAR ALCOVE','星の小間','#8eb8e8','stars']
];
export const ANNEX_ROOMS=extra.map(([id,name,jp,c,theme])=>({id,name,jp,c,theme,parent:id.slice(0,-1),track:Number(id[4])}));
export const ROOMS=[...MAIN_ROOMS,...ANNEX_ROOMS];
const byId=new Map(ROOMS.map(r=>[r.id,r]));
export const getRoom=id=>byId.get(id);
export const isRoomId=id=>byId.has(id);
export const isAnnex=id=>!!byId.get(id)?.parent;
export const parentOf=id=>byId.get(id)?.parent||null;
export const childrenOf=id=>ANNEX_ROOMS.filter(r=>r.parent===id);

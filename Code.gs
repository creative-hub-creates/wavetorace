/* Wave Racing multiplayer backend for Google Apps Script.
   1. Run setup() once in the Apps Script editor and authorize it.
   2. Deploy > New deployment > Web app.
   3. Execute as: Me. Who has access: Anyone.
   4. Copy the /exec URL into BACKEND_URL in index.html.
*/
const SHEET_NAME = 'Players';
const PLAYER_TTL_MS = 30000;
const MAX_PLAYERS = 5;

function setup() {
  const ss = SpreadsheetApp.create('Wave Racing Database');
  const sheet = ss.getSheets()[0];
  sheet.setName(SHEET_NAME);
  sheet.getRange(1, 1, 1, 9).setValues([['room','id','name','vehicle','progress','speed','finished','updatedAt','joinedAt']]);
  sheet.setFrozenRows(1);
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', ss.getId());
  Logger.log('Database: ' + ss.getUrl());
  return ss.getUrl();
}

function doGet() {
  return json_({ok:true, service:'Wave Racing backend', time:Date.now()});
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = String(body.action || '');
    if (!/^[A-Z0-9]{3,8}$/.test(String(body.room || '').toUpperCase())) throw new Error('Invalid room code');
    body.room = String(body.room).toUpperCase();
    const lock = LockService.getScriptLock();
    lock.waitLock(5000);
    try {
      if (action === 'join') return json_(join_(body));
      if (action === 'update') return json_(update_(body));
      if (action === 'state') return json_({ok:true, players:getRoom_(body.room)});
      if (action === 'reset') return json_(reset_(body));
      throw new Error('Unknown action');
    } finally { lock.releaseLock(); }
  } catch (err) { return json_({ok:false, error:String(err.message || err)}); }
}

function db_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('Run setup() once before deploying.');
  return SpreadsheetApp.openById(id).getSheetByName(SHEET_NAME);
}

function join_(b) {
  validatePlayer_(b);
  const existing = getRoom_(b.room);
  const alreadyJoined = existing.some(p => String(p.id) === String(b.id));
  if (!alreadyJoined && existing.length >= MAX_PLAYERS) throw new Error('Room is full. Maximum 5 players.');
  const sheet = db_(), row = findRow_(sheet,b.room,b.id), now=Date.now();
  const values=[b.room,b.id,clean_(b.name,18),clean_(b.vehicle,10),0,0,false,now,now];
  if(row) sheet.getRange(row,1,1,9).setValues([values]); else sheet.appendRow(values);
  purge_(); return {ok:true,players:getRoom_(b.room)};
}

function update_(b) {
  validatePlayer_(b);
  const sheet=db_(), row=findRow_(sheet,b.room,b.id), now=Date.now();
  const progress=Math.max(0,Math.min(100,Number(b.progress)||0));
  const speed=Math.max(0,Math.min(2,Number(b.speed)||0));
  const values=[b.room,b.id,clean_(b.name,18),clean_(b.vehicle,10),progress,speed,Boolean(b.finished)||progress>=100,now,now];
  if(row){ values[8]=sheet.getRange(row,9).getValue()||now; sheet.getRange(row,1,1,9).setValues([values]); } else sheet.appendRow(values);
  return {ok:true,players:getRoom_(b.room)};
}

function reset_(b) {
  const sheet=db_(), data=sheet.getDataRange().getValues(), now=Date.now();
  for(let i=1;i<data.length;i++) if(String(data[i][0])===b.room){ sheet.getRange(i+1,5,1,4).setValues([[0,0,false,now]]); }
  return {ok:true,players:getRoom_(b.room)};
}

function getRoom_(room) {
  purge_(); const data=db_().getDataRange().getValues(), now=Date.now(), out=[];
  for(let i=1;i<data.length;i++) if(String(data[i][0])===room && now-Number(data[i][7])<PLAYER_TTL_MS) out.push({id:String(data[i][1]),name:String(data[i][2]),vehicle:String(data[i][3]),progress:Number(data[i][4]),speed:Number(data[i][5]),finished:data[i][6]===true,updatedAt:Number(data[i][7])});
  return out.sort((a,b)=>b.progress-a.progress);
}

function findRow_(sheet,room,id) {
  const data=sheet.getDataRange().getValues();
  for(let i=1;i<data.length;i++) if(String(data[i][0])===room && String(data[i][1])===String(id)) return i+1;
  return 0;
}
function purge_(){
  const sheet=db_(), data=sheet.getDataRange().getValues(), cutoff=Date.now()-PLAYER_TTL_MS*4;
  for(let i=data.length-1;i>=1;i--) if(Number(data[i][7])<cutoff) sheet.deleteRow(i+1);
}
function validatePlayer_(b){ if(!b.id)throw new Error('Missing player ID'); if(!clean_(b.name,18))throw new Error('Missing name'); }
function clean_(s,n){ return String(s||'').replace(/[<>]/g,'').trim().slice(0,n); }
function json_(obj){ return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

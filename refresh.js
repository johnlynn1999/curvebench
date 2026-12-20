// Run with Node 20+ from the command line. No dependencies or API keys.
const {refresh} = require('./data.js');
refresh().then(snapshot=>{
  const file='arena-'+snapshot.date+'.json';
  require('node:fs').writeFileSync(file,JSON.stringify(snapshot,null,2),{flag:'wx'});
  console.log('Saved '+snapshot.points.length+' points to '+file+'. Import this file in Manage data.');
}).catch(error=>{
  console.error(error.code==='EEXIST' ? 'Snapshot already exists. Move it before saving again.' : error.message);
  process.exitCode=1;
});

const mongoose=require('mongoose');
mongoose.connect('mongodb://localhost:27017/jolof_papeterie').then(async()=>{
  const C=require('./models/Category');
  const updates=[
    {slug:'papier',name:'Papier',icon:'fas fa-file-alt',order:1},
    {slug:'registre-and-bloc-notes',name:'Registre & Bloc-notes',icon:'fas fa-book-open',order:2},
    {slug:'classeur-and-chemise',name:'Classeur & Chemise',icon:'fas fa-folder',order:3},
    {slug:'ecriture',name:'Ecriture',icon:'fas fa-pen',order:4},
    {slug:'tampons',name:'Tampon',icon:'fas fa-stamp',order:8},
    {slug:'correction',name:'Correction',icon:'fas fa-eraser',order:10},
    {slug:'informatique',name:'Informatique',icon:'fas fa-laptop',order:11},
    {slug:'cahiers',name:'Cahier',icon:'fas fa-book',order:14},
  ];
  for(const u of updates) await C.findOneAndUpdate({slug:u.slug},{name:u.name,icon:u.icon,order:u.order,isActive:true});
  const toDeact=['organisation','accessoires','mesures','sacs-and-cartables'];
  for(const s of toDeact) await C.findOneAndUpdate({slug:s},{isActive:false});
  const toCreate=[
    {name:'Coupe',icon:'fas fa-cut',order:5},
    {name:'Agrafes & Epingles',icon:'fas fa-thumbtack',order:6},
    {name:'Colle & Scotch',icon:'fas fa-tape',order:7},
    {name:'Cartouche & Toner',icon:'fas fa-print',order:9},
    {name:'Calculatrice',icon:'fas fa-calculator',order:12},
    {name:'Materiel scolaire',icon:'fas fa-graduation-cap',order:13},
    {name:'Livre',icon:'fas fa-book-reader',order:15},
  ];
  let created=0;
  for(const c of toCreate){
    const slug=c.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
    if(!await C.findOne({slug})){ await C.create({...c,isActive:true}); created++; }
  }
  const all=await C.find({isActive:true}).sort({order:1}).select('name slug order');
  console.log('=== Categories actives ===');
  all.forEach(c=>console.log(c.order+'. '+c.name+' ('+c.slug+')'));
  console.log('Nouvelles: '+created);
  process.exit(0);
}).catch(e=>{console.error('ERR:',e.message);process.exit(1);});

const mongoose=require('mongoose');
mongoose.connect('mongodb://localhost:27017/jolof_papeterie').then(async()=>{
  const P=require('./models/Product');
  const C=require('./models/Category');
  const prods=await P.find({isActive:true}).populate('category','name slug').select('name category mainImage');
  const cats=await C.find({isActive:true}).select('name slug');
  console.log('=== Produits par catégorie ===');
  const byCat={};
  prods.forEach(p=>{
    const slug=p.category?p.category.slug:'SANS_CATEGORIE';
    if(!byCat[slug]) byCat[slug]=0;
    byCat[slug]++;
  });
  Object.entries(byCat).sort((a,b)=>b[1]-a[1]).forEach(([s,n])=>console.log(n+' produits -> '+s));
  process.exit(0);
}).catch(e=>{console.error(e.message);process.exit(1);});

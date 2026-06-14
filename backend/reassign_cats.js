const mongoose=require('mongoose');
mongoose.connect('mongodb://localhost:27017/jolof_papeterie').then(async()=>{
  const P=require('./models/Product');
  const C=require('./models/Category');

  const descs = [
    { slug:'papier',                  desc:'Ramettes A4, papier photo, film de plastification. Compatible laser et jet d encre.' },
    { slug:'registre-and-bloc-notes', desc:'Registres rigides, blocs-notes spirale, carnets. Pour vos prises de notes professionnelles.' },
    { slug:'classeur-and-chemise',    desc:'Classeurs a levier, chemises elastiques, porte-documents. Organisez vos dossiers.' },
    { slug:'ecriture',                desc:'Stylos bille, feutres, crayons, surligneurs et marqueurs. Toutes les grandes marques.' },
    { slug:'coupe',                   desc:'Ciseaux, cutters, massicots. Precision et securite pour toutes vos decoupes.' },
    { slug:'agrafes-and-epingles',    desc:'Agrafeuses, agrafes, epingles, trombones. Les indispensables du classement.' },
    { slug:'colle-and-scotch',        desc:'Batons de colle, colles liquides, rubans adhesifs, scotch transparent.' },
    { slug:'tampons',                 desc:'Tampons encreurs, dateurs, post-it, notes adhesives. Pour marquer et annoter.' },
    { slug:'cartouche-and-toner',     desc:'Cartouches encre et toners HP, Canon, Armor. Impression laser et jet d encre.' },
    { slug:'correction',              desc:'Gommes, correcteurs liquides et rubans correcteurs. Documents toujours impeccables.' },
    { slug:'informatique',            desc:'Imprimantes, tablettes LCD et accessoires bureautique. Grandes marques.' },
    { slug:'calculatrice',            desc:'Calculatrices scientifiques, financieres et simples. Casio, Texas Instruments, Citizen.' },
    { slug:'materiel-scolaire',       desc:'Trousses, compas, regles, equerre. Tout le materiel pour eleves et etudiants.' },
    { slug:'cahiers',                 desc:'Cahiers cousus, spirale, piques, bloc-notes. Clairefontaine, Calligraphe et plus.' },
    { slug:'livre',                   desc:'Livres scolaires, dictionnaires, livres de lecture. Pour tous les niveaux.' },
  ];
  for(const d of descs){
    await C.findOneAndUpdate({slug:d.slug},{description:d.desc});
  }
  console.log('Descriptions: OK');

  const catClasseur = await C.findOne({slug:'classeur-and-chemise'});
  const catCoupe    = await C.findOne({slug:'coupe'});
  const catMateriel = await C.findOne({slug:'materiel-scolaire'});
  const inactiveCats= await C.find({slug:{$in:['organisation','accessoires','mesures','sacs-and-cartables']}});

  for(const ic of inactiveCats){
    let target = null;
    if(ic.slug==='organisation') target = catClasseur;
    if(ic.slug==='accessoires')  target = catCoupe;
    if(ic.slug==='mesures')      target = catMateriel;
    if(target){
      const r = await P.updateMany({category:ic._id},{$set:{category:target._id}});
      console.log(ic.slug+' -> '+target.slug+': '+r.modifiedCount+' produits');
    } else {
      const r = await P.updateMany({category:ic._id},{$set:{isActive:false}});
      console.log(ic.slug+' -> desactives: '+r.modifiedCount);
    }
  }

  const byCat={};
  const all=await P.find({isActive:true}).populate('category','slug');
  all.forEach(p=>{const s=p.category&&p.category.slug?p.category.slug:'SANS';byCat[s]=(byCat[s]||0)+1;});
  console.log('=== Final ===');
  Object.entries(byCat).sort((a,b)=>b[1]-a[1]).forEach(function(e){console.log(e[1]+' -> '+e[0]);});
  process.exit(0);
}).catch(function(e){console.error(e.message);process.exit(1);});

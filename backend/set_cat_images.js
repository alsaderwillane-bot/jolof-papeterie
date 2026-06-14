const mongoose=require('mongoose');
mongoose.connect('mongodb://localhost:27017/jolof_papeterie').then(async()=>{
  const C=require('./models/Category');

  const images = [
    { slug:'papier',                  img:'/uploads/CLAIRALFA-1979-Ramette-Papier-A4-80G-blanc-2-600x600.jpg' },
    { slug:'registre-and-bloc-notes', img:'/uploads/7000-cahier-brochure-rembordee-cousue-17x22-192p-seyes-70g-600x600.jpg' },
    { slug:'classeur-and-chemise',    img:'/uploads/55305e-exacompta-chemise-elastique-3-rabats-rouge.jpg' },
    { slug:'ecriture',                img:'/uploads/Stylo-a-bille-Vizz-Pochette-de-10-couleurs-SCHNEIDER.jpg' },
    { slug:'coupe',                   img:'/uploads/Ciseaux-13cm-Security-Stop-MAPED.jpg' },
    { slug:'agrafes-and-epingles',    img:'/uploads/Pot-a-crayon-ANIS-CEP.jpg' },
    { slug:'colle-and-scotch',        img:'/uploads/Baton-de-colle-20-g-GIOTTO.jpg' },
    { slug:'tampons',                 img:'/uploads/Tampon-TRODAT-4911-3-600x600.jpg' },
    { slug:'cartouche-and-toner',     img:'/uploads/toner-armor-pour-hp-q6000a-noir-2-500-pages-k12240ow.jpg' },
    { slug:'correction',              img:'/uploads/GommeTechnic600deMaped-600x600.jpg' },
    { slug:'informatique',            img:'/uploads/hp-hp-deskjet-2720-all-in-one-hp-deskjet-2720-all-600x600.jpg' },
    { slug:'calculatrice',            img:'/uploads/Calculatrice-Scientifique-TI-83-EDT.-Python-Texas-Instrument.jpg' },
    { slug:'materiel-scolaire',       img:'/uploads/Compas-Balustre-MAPED.jpg' },
    { slug:'cahiers',                 img:'/uploads/Lot-de-5-Cahier-Ecolier-96P-17X22-70G-Couverture-Polypro.jpg' },
    { slug:'livre',                   img:'/uploads/4908e967-0d1a-491f-84c2-9f9ee440e80e.jpg' },
  ];

  let count=0;
  for(const e of images){
    const r=await C.findOneAndUpdate({slug:e.slug},{image:e.img});
    if(r){ console.log('OK: '+e.slug); count++; }
    else  console.log('NOT FOUND: '+e.slug);
  }
  console.log('Total: '+count+' categories mises a jour');
  process.exit(0);
}).catch(function(e){console.error(e.message);process.exit(1);});

/**
 * Jolof Papeterie — Chatbot personnalisé
 * Chatbot FAQ avec quick replies et fallback WhatsApp
 */
(function() {
  'use strict';

  // ── Base de connaissances ──────────────────────────────────────
  const KB = [
    {
      keys: ['horaire','heure','ouvert','ouverture','ferme','fermé','disponible','quand'],
      answer: '🕐 Nous sommes ouverts <strong>du lundi au samedi de 08h00 à 19h00</strong>.<br>Fermé le dimanche et les jours fériés.',
      quick: ['📍 Notre adresse', '📞 Nous appeler', '🛍️ Commander en ligne']
    },
    {
      keys: ['adresse','localisation','lieu','où','situé','trouver','venir','colobane','dakar'],
      answer: '📍 Nous sommes situés au <strong>Marché Colobane, Dakar, Sénégal</strong>.<br>Facile d\'accès, parking disponible à proximité.',
      quick: ['🕐 Horaires', '📞 Nous appeler', '🗺️ Voir sur Google Maps']
    },
    {
      keys: ['telephone','téléphone','appeler','contact','numéro','numero','joindre','whatsapp'],
      answer: '📞 Vous pouvez nous joindre au <strong>+221 77 295 20 93</strong><br>ou directement sur WhatsApp pour commander rapidement !',
      quick: ['💬 Ouvrir WhatsApp', '🕐 Horaires', '🛍️ Voir les produits']
    },
    {
      keys: ['livraison','livrer','délivrer','délai','reception','reçu','recev'],
      answer: '🚚 Nous proposons la <strong>livraison à Dakar</strong>.<br>Délai : <strong>24 à 48h</strong> après confirmation de commande.<br>Contactez-nous sur WhatsApp pour connaître les tarifs selon votre zone.',
      quick: ['💬 Commander sur WhatsApp', '📞 Nous appeler', '🛍️ Voir les produits']
    },
    {
      keys: ['commander','commande','acheter','achat','passer','panier'],
      answer: '🛍️ Pour commander, vous avez 3 options :<br><br>1️⃣ <strong>En ligne</strong> sur notre site → ajoutez au panier<br>2️⃣ <strong>WhatsApp</strong> → +221 77 295 20 93<br>3️⃣ <strong>En boutique</strong> → Marché Colobane',
      quick: ['💬 Commander sur WhatsApp', '🛍️ Voir les produits', '📍 Notre adresse']
    },
    {
      keys: ['paiement','payer','prix','tarif','coût','cout','combien','fcfa'],
      answer: '💳 Nous acceptons :<br>• <strong>Espèces</strong> en boutique<br>• <strong>Orange Money / Wave</strong><br>• <strong>Virement bancaire</strong><br><br>Les prix sont indiqués en FCFA sur chaque produit.',
      quick: ['🛍️ Voir les produits', '💬 Commander sur WhatsApp', '📞 Nous appeler']
    },
    {
      keys: ['produit','catalogue','article','fourniture','papeterie','scolaire','bureau'],
      answer: '📦 Nous proposons <strong>15 catégories</strong> de produits :<br><br>✏️ Écriture • 📄 Papier • 📚 Cahiers<br>🖨️ Cartouches & Toners • 💻 Informatique<br>📐 Matériel scolaire • 🗂️ Classeurs...<br><br>Et bien plus encore !',
      quick: ['🛍️ Voir tous les produits', '💬 Commander sur WhatsApp', '🏷️ Nos marques']
    },
    {
      keys: ['marque','schneider','clairefontaine','maped','armor','hp','exacompta'],
      answer: '🏷️ Nos marques partenaires :<br><br>• <strong>SCHNEIDER</strong> — Stylos & écriture<br>• <strong>CLAIREFONTAINE</strong> — Papier & cahiers<br>• <strong>MAPED</strong> — Matériel scolaire<br>• <strong>ARMOR</strong> — Cartouches & toners<br>• <strong>HP</strong> — Imprimantes<br>• <strong>EXACOMPTA</strong> — Classeurs',
      quick: ['🛍️ Voir les produits', '💬 Commander sur WhatsApp']
    },
    {
      keys: ['retour','rembours','echanger','échange','problème','probleme','défaut','defaut','cassé','casse'],
      answer: '🔄 Pour tout retour ou échange, contactez-nous <strong>dans les 7 jours</strong> suivant l\'achat.<br>Produit défectueux ? Nous le remplaçons sans frais.',
      quick: ['💬 Contacter sur WhatsApp', '📞 Nous appeler']
    },
    {
      keys: ['imprimante','toner','cartouche','encre','laser','jet'],
      answer: '🖨️ Nous avons un large choix de <strong>cartouches et toners</strong> compatibles :<br>• HP, Canon, Brother, Samsung<br>• Marque ARMOR — qualité pro<br><br>Dites-nous votre modèle d\'imprimante pour qu\'on vous guide !',
      quick: ['💬 Demander sur WhatsApp', '🛍️ Voir les cartouches']
    },
    {
      keys: ['stylo','crayon','surligneur','feutre','écriture','ecriture','bille','roller'],
      answer: '✏️ Notre rayon écriture comprend :<br>• Stylos bille, roller, 4 couleurs<br>• Surligneurs classiques & pastel<br>• Crayons de couleur, feutres<br><br>Marques : <strong>SCHNEIDER</strong> & <strong>MAPED</strong>',
      quick: ['🛍️ Voir les produits', '💬 Commander sur WhatsApp']
    },
    {
      keys: ['cahier','papier','ramette','feuille','classeur','chemise','dossier'],
      answer: '📄 Nos fournitures de bureau :<br>• Ramettes A4 80g (blanc, couleurs fluo)<br>• Cahiers 96p et 192p séyès, grands carreaux<br>• Classeurs, chemises, dossiers suspendus<br><br>Marques : <strong>CLAIREFONTAINE</strong> & <strong>EXACOMPTA</strong>',
      quick: ['🛍️ Voir les produits', '💬 Commander sur WhatsApp']
    },
    {
      keys: ['bonjour','bonsoir','salut','hello','hi','allo','allô'],
      answer: '👋 Bonjour ! Bienvenue chez <strong>Jolof Papeterie</strong> !<br>Je suis votre assistant virtuel. Comment puis-je vous aider ?',
      quick: ['🛍️ Voir les produits', '📦 Commander', '🕐 Horaires', '📍 Adresse']
    },
    {
      keys: ['merci','super','parfait','excellent','ok','okay','bien','bonne'],
      answer: '😊 Avec plaisir ! N\'hésitez pas si vous avez d\'autres questions.<br>Bonne journée ! 🌟',
      quick: ['🛍️ Voir les produits', '💬 Commander sur WhatsApp']
    }
  ];

  const FALLBACK = {
    answer: '🤔 Je n\'ai pas bien compris votre question.<br>Voulez-vous que je vous mette en contact avec notre équipe sur WhatsApp ?',
    quick: ['💬 Contacter sur WhatsApp', '🕐 Horaires', '📍 Adresse', '📦 Commander']
  };

  const QUICK_ACTIONS = {
    '💬 Commander sur WhatsApp':   () => window.open('https://wa.me/221772952093?text=Bonjour%20Jolof%20Papeterie%2C%20je%20souhaite%20passer%20une%20commande.', '_blank'),
    '💬 Ouvrir WhatsApp':          () => window.open('https://wa.me/221772952093', '_blank'),
    '💬 Contacter sur WhatsApp':   () => window.open('https://wa.me/221772952093', '_blank'),
    '💬 Demander sur WhatsApp':    () => window.open('https://wa.me/221772952093', '_blank'),
    '📞 Nous appeler':             () => window.open('tel:+221772952093'),
    '🗺️ Voir sur Google Maps':     () => window.open('https://maps.google.com/?q=Marché+Colobane+Dakar+Sénégal', '_blank'),
    '🛍️ Voir les produits':        () => { window.location.href = getShopUrl(); },
    '🛍️ Voir tous les produits':   () => { window.location.href = getShopUrl(); },
    '🛍️ Voir les cartouches':      () => { window.location.href = getShopUrl() + '?cat=cartouche-and-toner'; },
    '🕐 Horaires':                  () => chatbot.sendQuick('Horaires'),
    '📍 Notre adresse':             () => chatbot.sendQuick('Adresse'),
    '📍 Adresse':                   () => chatbot.sendQuick('Adresse'),
    '📞 Nous appeler':              () => window.open('tel:+221772952093'),
    '📦 Commander':                 () => chatbot.sendQuick('Commander'),
    '🏷️ Nos marques':              () => chatbot.sendQuick('Marques'),
  };

  function getShopUrl() {
    const p = window.location.pathname;
    if (p.includes('/pages/')) return './shop.html';
    if (p.includes('/admin/')) return '../pages/shop.html';
    return 'pages/shop.html';
  }

  // ── HTML du chatbot ─────────────────────────────────────────────
  const CSS = `
  #jp-chatbot-btn {
    position: fixed; bottom: 100px; right: 30px; z-index: 9998;
    width: 58px; height: 58px; border-radius: 50%;
    background: linear-gradient(135deg, #0b2c6d, #1a3f8f);
    box-shadow: 0 4px 20px rgba(11,44,109,.35);
    display: flex; align-items: center; justify-content: center;
    cursor: pointer; border: none;
    transition: transform .3s cubic-bezier(.34,1.2,.64,1), box-shadow .3s ease;
  }
  #jp-chatbot-btn:hover { transform: scale(1.1); box-shadow: 0 6px 28px rgba(11,44,109,.45); }
  #jp-chatbot-btn svg { width: 26px; height: 26px; fill: #fff; }
  #jp-chatbot-btn .jp-notif {
    position: absolute; top: 2px; right: 2px;
    width: 14px; height: 14px; border-radius: 50%;
    background: #f47920; border: 2px solid #fff;
    animation: jp-pulse 2s infinite;
  }
  @keyframes jp-pulse {
    0%,100% { transform: scale(1); }
    50% { transform: scale(1.2); }
  }

  #jp-chatbot-win {
    position: fixed; bottom: 168px; right: 30px; z-index: 9999;
    width: 340px; max-height: 520px;
    background: #fff; border-radius: 20px;
    box-shadow: 0 12px 50px rgba(0,0,0,.18);
    display: flex; flex-direction: column;
    overflow: hidden; opacity: 0; pointer-events: none;
    transform: translateY(20px) scale(.95);
    transition: opacity .3s ease, transform .3s cubic-bezier(.34,1.2,.64,1);
  }
  #jp-chatbot-win.open { opacity: 1; pointer-events: all; transform: translateY(0) scale(1); }

  .jp-chat-header {
    background: linear-gradient(135deg, #0b2c6d, #1a3f8f);
    padding: 16px 18px; display: flex; align-items: center; gap: 12px;
  }
  .jp-chat-avatar {
    width: 40px; height: 40px; border-radius: 50%;
    background: linear-gradient(135deg, #f47920, #d4610d);
    display: flex; align-items: center; justify-content: center;
    font-weight: 800; font-size: 14px; color: #fff; flex-shrink: 0;
    font-family: 'Poppins', sans-serif;
  }
  .jp-chat-header-info .name { font-weight: 700; font-size: .88rem; color: #fff; font-family: 'Poppins', sans-serif; }
  .jp-chat-header-info .status { font-size: .72rem; color: rgba(255,255,255,.7); display: flex; align-items: center; gap: 5px; margin-top: 2px; }
  .jp-chat-header-info .status::before { content:''; width:7px; height:7px; border-radius:50%; background:#4ade80; display:inline-block; }
  .jp-chat-close { margin-left: auto; background: rgba(255,255,255,.15); border: none; color: #fff; width: 28px; height: 28px; border-radius: 50%; cursor: pointer; font-size: 14px; display: flex; align-items: center; justify-content: center; transition: background .2s; }
  .jp-chat-close:hover { background: rgba(255,255,255,.25); }

  .jp-chat-msgs {
    flex: 1; overflow-y: auto; padding: 16px;
    display: flex; flex-direction: column; gap: 12px;
    scroll-behavior: smooth;
  }
  .jp-chat-msgs::-webkit-scrollbar { width: 4px; }
  .jp-chat-msgs::-webkit-scrollbar-track { background: transparent; }
  .jp-chat-msgs::-webkit-scrollbar-thumb { background: #e0e0e0; border-radius: 4px; }

  .jp-msg { display: flex; flex-direction: column; max-width: 88%; }
  .jp-msg.bot { align-self: flex-start; }
  .jp-msg.user { align-self: flex-end; }
  .jp-msg .bubble {
    padding: 10px 14px; border-radius: 16px; font-size: .82rem; line-height: 1.55;
    font-family: 'Inter', 'Poppins', sans-serif;
  }
  .jp-msg.bot .bubble {
    background: #f1f4fb; color: #1a1a2a; border-bottom-left-radius: 4px;
  }
  .jp-msg.user .bubble {
    background: linear-gradient(135deg, #0b2c6d, #1a3f8f); color: #fff; border-bottom-right-radius: 4px;
  }
  .jp-msg .time { font-size: .68rem; color: #aaa; margin-top: 4px; padding: 0 4px; }
  .jp-msg.user .time { text-align: right; }

  .jp-quick-replies {
    display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; padding: 0 16px 12px;
  }
  .jp-qr-btn {
    background: #fff; border: 1.5px solid #0b2c6d; color: #0b2c6d;
    border-radius: 20px; padding: 5px 12px; font-size: .76rem; font-weight: 600;
    cursor: pointer; font-family: 'Poppins', sans-serif;
    transition: all .2s ease; white-space: nowrap;
  }
  .jp-qr-btn:hover { background: #0b2c6d; color: #fff; }
  .jp-qr-btn.orange { border-color: #f47920; color: #f47920; }
  .jp-qr-btn.orange:hover { background: #f47920; color: #fff; }

  .jp-typing { display: flex; align-items: center; gap: 4px; padding: 10px 14px; background: #f1f4fb; border-radius: 16px; border-bottom-left-radius: 4px; width: fit-content; }
  .jp-typing span { width: 7px; height: 7px; border-radius: 50%; background: #0b2c6d; opacity: .5; animation: jp-bounce .9s infinite; }
  .jp-typing span:nth-child(2) { animation-delay: .15s; }
  .jp-typing span:nth-child(3) { animation-delay: .3s; }
  @keyframes jp-bounce { 0%,60%,100% { transform: translateY(0); } 30% { transform: translateY(-6px); } }

  .jp-chat-input-wrap {
    padding: 12px 16px; border-top: 1px solid #f0f0f0;
    display: flex; gap: 8px; align-items: center;
  }
  #jp-chat-input {
    flex: 1; border: 1.5px solid #e8e8e8; border-radius: 24px;
    padding: 9px 16px; font-size: .82rem; outline: none;
    font-family: 'Poppins', sans-serif; color: #333; background: #fafafa;
    transition: border-color .2s;
  }
  #jp-chat-input:focus { border-color: #0b2c6d; background: #fff; }
  #jp-chat-send {
    width: 38px; height: 38px; border-radius: 50%; border: none; flex-shrink: 0;
    background: linear-gradient(135deg, #f47920, #d4610d);
    color: #fff; cursor: pointer; display: flex; align-items: center; justify-content: center;
    transition: transform .2s ease;
  }
  #jp-chat-send:hover { transform: scale(1.1); }
  #jp-chat-send svg { width: 16px; height: 16px; fill: #fff; }

  @media (max-width: 480px) {
    #jp-chatbot-win { width: calc(100vw - 20px); right: 10px; bottom: 160px; }
    #jp-chatbot-btn { bottom: 96px; right: 16px; }
  }
  `;

  const HTML = `
  <button id="jp-chatbot-btn" aria-label="Ouvrir le chat">
    <svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-3 11H7v-2h10v2zm0-3H7V8h10v2z"/></svg>
    <span class="jp-notif"></span>
  </button>
  <div id="jp-chatbot-win" role="dialog" aria-label="Chat Jolof Papeterie">
    <div class="jp-chat-header">
      <div class="jp-chat-avatar">JP</div>
      <div class="jp-chat-header-info">
        <div class="name">Jolof Papeterie</div>
        <div class="status">Assistant virtuel — En ligne</div>
      </div>
      <button class="jp-chat-close" id="jp-chat-close" aria-label="Fermer">✕</button>
    </div>
    <div class="jp-chat-msgs" id="jp-chat-msgs"></div>
    <div class="jp-quick-replies" id="jp-quick-replies"></div>
    <div class="jp-chat-input-wrap">
      <input type="text" id="jp-chat-input" placeholder="Écrivez votre message…" maxlength="200" autocomplete="off">
      <button id="jp-chat-send" aria-label="Envoyer">
        <svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
      </button>
    </div>
  </div>
  `;

  // ── Injection ───────────────────────────────────────────────────
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const wrapper = document.createElement('div');
  wrapper.innerHTML = HTML;
  document.body.appendChild(wrapper);

  // ── State ────────────────────────────────────────────────────────
  const win     = document.getElementById('jp-chatbot-win');
  const btn     = document.getElementById('jp-chatbot-btn');
  const msgs    = document.getElementById('jp-chat-msgs');
  const input   = document.getElementById('jp-chat-input');
  const send    = document.getElementById('jp-chat-send');
  const qrWrap  = document.getElementById('jp-quick-replies');
  const closeBtn= document.getElementById('jp-chat-close');
  let isOpen    = false;
  let typingEl  = null;

  // ── Helpers ──────────────────────────────────────────────────────
  function now() {
    return new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  function addMsg(text, who, skipTime) {
    const div = document.createElement('div');
    div.className = 'jp-msg ' + who;
    div.innerHTML = `<div class="bubble">${text}</div>${skipTime ? '' : `<div class="time">${now()}</div>`}`;
    msgs.appendChild(div);
    msgs.scrollTop = msgs.scrollHeight;
    return div;
  }

  function showTyping() {
    typingEl = document.createElement('div');
    typingEl.className = 'jp-msg bot';
    typingEl.innerHTML = '<div class="jp-typing"><span></span><span></span><span></span></div>';
    msgs.appendChild(typingEl);
    msgs.scrollTop = msgs.scrollHeight;
  }

  function removeTyping() {
    if (typingEl) { typingEl.remove(); typingEl = null; }
  }

  function setQuickReplies(replies) {
    qrWrap.innerHTML = '';
    (replies || []).forEach(r => {
      const b = document.createElement('button');
      b.className = 'jp-qr-btn' + (r.includes('WhatsApp') ? ' orange' : '');
      b.textContent = r;
      b.onclick = () => handleQuickReply(r);
      qrWrap.appendChild(b);
    });
  }

  function botReply(answer, quick, delay) {
    showTyping();
    setTimeout(() => {
      removeTyping();
      addMsg(answer, 'bot');
      setQuickReplies(quick);
    }, delay || 800);
  }

  // ── Intelligence ─────────────────────────────────────────────────
  function findAnswer(text) {
    const t = text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    for (const entry of KB) {
      if (entry.keys.some(k => t.includes(k))) return entry;
    }
    return null;
  }

  function handleInput(text) {
    if (!text.trim()) return;
    addMsg(text, 'user');
    qrWrap.innerHTML = '';
    input.value = '';

    const entry = findAnswer(text);
    if (entry) {
      botReply(entry.answer, entry.quick);
    } else {
      botReply(FALLBACK.answer, FALLBACK.quick);
    }
  }

  function handleQuickReply(label) {
    if (QUICK_ACTIONS[label]) {
      QUICK_ACTIONS[label]();
      return;
    }
    // Cherche par texte simplifié
    const clean = label.replace(/[^a-zA-ZÀ-ÿ\s]/g, '').trim().toLowerCase();
    handleInput(clean);
  }

  // ── Chatbot public API ───────────────────────────────────────────
  const chatbot = {
    sendQuick(text) { handleInput(text); }
  };

  // ── Événements ──────────────────────────────────────────────────
  btn.onclick = () => {
    isOpen = !isOpen;
    win.classList.toggle('open', isOpen);
    btn.querySelector('.jp-notif')?.remove();
    if (isOpen && msgs.children.length === 0) {
      setTimeout(() => {
        botReply(
          '👋 Bonjour ! Je suis l\'assistant de <strong>Jolof Papeterie</strong>.<br>Comment puis-je vous aider aujourd\'hui ?',
          ['🛍️ Voir les produits', '📦 Commander', '🕐 Horaires', '📍 Adresse', '💬 Commander sur WhatsApp'],
          400
        );
      }, 200);
    }
  };

  closeBtn.onclick = () => {
    isOpen = false;
    win.classList.remove('open');
  };

  send.onclick = () => handleInput(input.value);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') handleInput(input.value); });

  // Fermer si clic en dehors
  document.addEventListener('click', e => {
    if (isOpen && !win.contains(e.target) && !btn.contains(e.target)) {
      isOpen = false;
      win.classList.remove('open');
    }
  });

})();

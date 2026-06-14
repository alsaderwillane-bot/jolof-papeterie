const express = require('express');
const router  = express.Router();
const crypto  = require('crypto');
const Order   = require('../models/Order');

const SITE_URL = process.env.SITE_URL || 'https://www.jolofpapeterie.site';

// POST /api/payments/paytech-init
// Crée une session de paiement PayTech et retourne l'URL de redirection
router.post('/paytech-init', async (req, res) => {
  try {
    const { orderNumber, amount, customerName, customerEmail } = req.body;
    if (!amount || !orderNumber) {
      return res.status(400).json({ success: false, message: 'Montant et numéro de commande requis' });
    }

    const payload = {
      item_name:    `Commande Jolof Papeterie N° ${orderNumber}`,
      item_price:   Math.round(amount),
      currency:     'XOF',
      ref_command:  orderNumber,
      command_name: `Jolof Papeterie – Commande ${orderNumber}`,
      env:          process.env.PAYTECH_ENV || 'test',
      ipn_url:      `${SITE_URL}/api/payments/paytech-notify`,
      success_url:  `${SITE_URL}/pages/checkout.html?paiement=succes&ref=${orderNumber}`,
      cancel_url:   `${SITE_URL}/pages/checkout.html?paiement=annule`,
      custom_field: JSON.stringify({ orderNumber, customerName: customerName || '' }),
    };

    const response = await fetch('https://paytech.sn/api/payment/request-payment', {
      method:  'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept:         'application/json',
        API_KEY:        process.env.PAYTECH_API_KEY,
        API_SECRET:     process.env.PAYTECH_API_SECRET,
      },
      body:    JSON.stringify(payload),
    });

    const data = await response.json();

    if (data.success === 1 && data.redirect_url) {
      res.json({ success: true, redirectUrl: data.redirect_url, token: data.token });
    } else {
      console.error('PayTech error:', data);
      res.status(400).json({ success: false, message: data.errors?.[0] || 'Erreur PayTech', details: data });
    }
  } catch (err) {
    console.error('PayTech init error:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur paiement' });
  }
});

// POST /api/payments/paytech-notify  (IPN)
// PayTech appelle cette URL après chaque paiement complété
router.post('/paytech-notify', async (req, res) => {
  try {
    const { ref_command, type_event, API_KEY_SHA256, API_SECRET_SHA256 } = req.body;

    // Vérifier la signature PayTech
    const expectedKey    = crypto.createHash('sha256').update(process.env.PAYTECH_API_KEY).digest('hex');
    const expectedSecret = crypto.createHash('sha256').update(process.env.PAYTECH_API_SECRET).digest('hex');

    if (API_KEY_SHA256 !== expectedKey || API_SECRET_SHA256 !== expectedSecret) {
      console.warn('PayTech IPN: signature invalide');
      return res.status(403).json({ message: 'Signature invalide' });
    }

    if (type_event === 'sale_complete' && ref_command) {
      await Order.findOneAndUpdate(
        { orderNumber: ref_command },
        { paymentStatus: 'paid', status: 'confirmed' }
      );
      console.log(`Commande ${ref_command} payée via PayTech`);
    }

    res.json({ message: 'OK' });
  } catch (err) {
    console.error('PayTech IPN error:', err);
    res.status(500).json({ message: 'Erreur' });
  }
});

module.exports = router;

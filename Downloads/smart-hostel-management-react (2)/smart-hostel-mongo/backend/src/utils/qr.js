const QRCode = require('qrcode');
const { v4: uuidv4 } = require('uuid');

// Generates a unique token for a visitor pass and its QR code as a
// base64 data URL (easy to render directly in an <img src="..."> tag,
// no file storage needed).
async function generateVisitorQR(visitorId) {
  const token = `VISITOR-${visitorId}-${uuidv4().slice(0, 8).toUpperCase()}`;
  const dataUrl = await QRCode.toDataURL(token, { width: 300 });
  return { token, dataUrl };
}

module.exports = { generateVisitorQR };

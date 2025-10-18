import axios from 'axios';

const API_KEY = process.env.API_KEY_2CAPTCHA;
export const resolverCaptcha = async (siteKey, pageUrl, emit = () => {}) => {
  try {
    emit("🧠 Enviando captcha a 2Captcha...");
    const { data: inRes } = await axios.get('http://2captcha.com/in.php', {
      params: {
        key: API_KEY,
        method: 'userrecaptcha',
        googlekey: siteKey,
        pageurl: pageUrl,
        json: 1
      }
    });

    if (inRes.status !== 1) {
      throw new Error('Error enviando captcha: ' + JSON.stringify(inRes));
    }

    const id = inRes.request;
    emit(`✅ Captcha enviado (ID: ${id})`);
    
    await delay(20000); // esperar antes de comenzar a consultar

    while (true) {
      const { data: res } = await axios.get('http://2captcha.com/res.php', {
        params: {
          key: API_KEY,
          action: 'get',
          id,
          json: 1
        }
      });

      if (res.status === 1) {
        emit("✅ Captcha resuelto correctamente.");
        return res.request; // token
      }

      if (res.request !== 'CAPCHA_NOT_READY') {
        throw new Error('Error resolviendo captcha: ' + res.request);
      }

      emit("⏳ Aún sin resolver, reintentando en 5s...");
      await delay(5000);
    }
  } catch (error) {
    emit("❌ Error en la resolución del captcha.");
    throw error;
  }
};

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
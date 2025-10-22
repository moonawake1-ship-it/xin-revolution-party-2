(function(){
  // Contact form
  const contactForm = document.getElementById('contact-form');
  if (contactForm){
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(contactForm);
      const payload = Object.fromEntries(fd.entries());
      const res = await fetch('/api/contact', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify(payload)
      });
      document.getElementById('contact-result').textContent = res.ok ? '已送出，感謝！' : '送出失敗';
      if (res.ok) contactForm.reset();
    });
  }

  // Stripe donate
  const donationForm = document.getElementById('donation-form');
  if (donationForm && window.Stripe){
    const stripe = pk_test_51SL30dAJNoO2B62ZXJCgQtmLuoP4Ju2iVG9wrqWOz5Wm4RkCzWdrPTFJm7taykidEptze9F7MQOwD3sNAmIKMnAC00GTs2NnDq;
    const elements = stripe.elements();
    const card = elements.create('card', { hidePostalCode:true });
    card.mount('#card-element');

    donationForm.addEventListener('submit', async (e)=>{
      e.preventDefault();
      const amount = Math.max(50, parseInt(document.getElementById('amount').value || '500', 10)) * 100;
      const r = await fetch('/api/create-payment-intent', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ product: 'Donation', amount, currency: 'twd' })
      });
      const { clientSecret } = await r.json();
      const { paymentIntent, error } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: { card }
      });
      const result = document.getElementById('pay-result');
      if (error) result.textContent = '付款失敗：' + error.message;
      else if (paymentIntent && paymentIntent.status === 'succeeded') result.textContent = '付款成功，感謝支持！';
    });
  }
})();

function buyProduct(name, amount){
  (async () => {
    const r = await fetch('/api/create-payment-intent', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ product: name, amount, currency: 'twd' })
    });
    const { clientSecret } = await r.json();
    const stripe = Stripe('pk_test_replace_with_your_publishable_key'); // ← 換成你的 Publishable Key
    const elements = stripe.elements();
    const card = elements.create('card');
    const mountWrap = document.createElement('div');
    mountWrap.className = 'card-element';
    document.body.appendChild(mountWrap);
    card.mount(mountWrap);
    const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, { payment_method: { card } });
    alert(error ? ('付款失敗：' + error.message) : '付款成功！');
    if (!error) mountWrap.remove();
  })();
}

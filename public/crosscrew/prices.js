async function showPlanPrices() {
  const label = document.querySelector('[data-plan-prices]')
  if (!label) return
  try {
    const response = await fetch('/.netlify/functions/crosscrew-prices')
    if (!response.ok) return
    const plans = await response.json()
    if (plans?.monthly && plans.yearly) {
      label.textContent = 'US ' + plans.monthly + ' monthly or ' + plans.yearly + ' yearly'
    }
  } catch {
    // The static text directs visitors to pricing in the app, even when offline.
  }
}
showPlanPrices()

import { auth } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
import API from "./api.js";

let selectedPlanData = null;

window.RAZORPAY_KEY_ID = 'rzp_test_SdFHUonjBpZYQe';

function loadRazorpayScript() {
    return new Promise((resolve) => {
        if (window.Razorpay) {
            resolve();
            return;
        }
        
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.async = true;
        
        script.onload = () => {
            console.log('Razorpay loaded successfully');
            resolve();
        };
        
        script.onerror = () => {
            console.error('Failed to load Razorpay script');
            alert('Failed to load payment system. Please check your internet connection.');
            resolve();
        };
        
        document.head.appendChild(script);
    });
}

document.addEventListener('DOMContentLoaded', async function() {
    await loadRazorpayScript();
    await API.init();
    checkAuthStatus();
});

function checkAuthStatus() {
    const user = API.getCurrentUser();
    if (user) {
        document.getElementById('userSection').style.display = 'flex';
        document.getElementById('authSection').style.display = 'none';
        document.getElementById('userName').textContent = user.name;
        if (user.isPremium) document.getElementById('premiumBadge').style.display = 'inline-block';
    }
}

function selectPlan(planType, amount) {
    const currentUser = API.getCurrentUser();
    
    if (!currentUser) {
        alert('Please sign in to subscribe to premium');
        window.location.href = 'index.html';
        return;
    }
    
    if (currentUser.isPremium) {
        alert('You are already a premium member!');
        return;
    }
    
    let planName = '';
    let duration = '';
    
    switch(planType) {
        case 'monthly':
            planName = 'Monthly Premium';
            duration = '1 Month';
            break;
        case 'quarterly':
            planName = 'Quarterly Premium';
            duration = '3 Months';
            break;
        case 'yearly':
            planName = 'Yearly Premium';
            duration = '12 Months';
            break;
    }
    
    window.selectedPlan = {
        type: planType,
        name: planName,
        duration: duration,
        amount: amount
    };
    
    document.getElementById('selectedPlanName').textContent = planName;
    document.getElementById('selectedDuration').textContent = duration;
    document.getElementById('selectedAmount').textContent = '₹' + amount;
    document.getElementById('payAmount').textContent = '₹' + amount;
    
    document.getElementById('paymentModal').classList.add('active');
}

async function processPayment() {
    const planData = window.selectedPlan;
    if (!planData) {
        alert('Please select a plan first');
        return;
    }
    
    const user = API.getCurrentUser();
    if (!user) {
        alert('Please sign in first');
        return;
    }
    
    await loadRazorpayScript();
    
    if (typeof Razorpay === 'undefined') {
        alert('Payment system not loaded. Please refresh the page and try again.');
        return;
    }
    
    showPaymentProcessing();
    window.selectedPlan = planData;
    
    try {
        const response = await fetch('http://localhost:3000/api/create-order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                amount: planData.amount,
                planName: planData.name
            })
        });
        
        const order = await response.json();
        
        if (order.error) {
            throw new Error(order.error);
        }
        
        const options = {
            key: order.key_id || window.RAZORPAY_KEY_ID,
            order_id: order.id,
            amount: order.amount,
            currency: order.currency,
            name: 'E-Library Premium',
            description: planData.name,
            theme: {
                color: '#B8860B'
            },
            handler: async function(paymentResponse) {
                showPaymentSuccess();
                try {
                    await API.subscribePremium(planData.type, planData.amount, {
                        razorpay_order_id: paymentResponse.razorpay_order_id,
                        razorpay_payment_id: paymentResponse.razorpay_payment_id,
                        razorpay_signature: paymentResponse.razorpay_signature
                    });
                } catch (e) {
                    console.log('Subscription update error - payment already received:', e);
                }
            },
            modal: {
                ondismiss: function() {
                    location.reload();
                }
            }
        };
        
        if (typeof Razorpay === 'undefined') {
            throw new Error('Razorpay not loaded');
        }
        
        var rzp1 = new Razorpay(options);
        rzp1.open();
    } catch (error) {
        console.error('Payment error:', error);
        alert('Error: ' + error.message);
        location.reload();
    }
}

function showPaymentProcessing() {
    const modal = document.querySelector('.payment-modal');
    modal.innerHTML = `
        <div style="text-align: center; padding: 3rem;">
            <div style="font-size: 4rem; margin-bottom: 1rem;">⏳</div>
            <h2>Processing Payment...</h2>
            <p style="margin-top: 1rem; color: var(--text-dark); opacity: 0.7;">Please wait while we confirm your payment</p>
        </div>
    `;
}

function showPaymentSuccess() {
    const modal = document.querySelector('.payment-modal');
    modal.innerHTML = `
        <div style="text-align: center; padding: 3rem;">
            <div style="font-size: 5rem; margin-bottom: 1rem; animation: bounce 0.5s ease;">✨</div>
            <h2 style="color: var(--premium-gold); font-family: 'Playfair Display', serif; font-size: 2rem; margin-bottom: 1rem;">
                Welcome to Premium!
            </h2>
            <p style="font-size: 1.2rem; margin-bottom: 2rem;">
                Your payment was successful
            </p>
            <div style="background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%); 
                        color: white; padding: 1.5rem; border-radius: 12px; margin-bottom: 2rem;">
                <div style="font-size: 1.1rem; font-weight: 600;">✓ Premium Member</div>
                <div style="opacity: 0.9; margin-top: 0.5rem;">You now have unlimited access to all premium books!</div>
            </div>
            <button onclick="completePremiumActivation()" class="btn-primary" 
                    style="padding: 1rem 2rem; font-size: 1.1rem;">
                Start Reading
            </button>
        </div>
        <style>
            @keyframes bounce {
                0%, 100% { transform: translateY(0); }
                50% { transform: translateY(-20px); }
            }
        </style>
    `;
}

function completePremiumActivation() {
    closeModal('paymentModal');
    alert('Congratulations! You can now access all premium books.');
    window.location.href = 'index.html';
}

window.selectPlan = selectPlan;
window.processPayment = processPayment;
window.completePremiumActivation = completePremiumActivation;

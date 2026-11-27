/* -------------------------------------------------
   scripts.js – Landing Page Interactivity
   ------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
    // Handle Contact Form Submission
    const contactForm = document.querySelector('.cta form');
    if (contactForm) {
        contactForm.addEventListener('submit', (event) => {
            event.preventDefault(); // Prevent default form submission

            const nameInput = contactForm.querySelector('input[type="text"]');
            const emailInput = contactForm.querySelector('input[type="email"]');

            const formData = {
                name: nameInput.value,
                email: emailInput.value,
                timestamp: new Date().toISOString()
            };

            // Store data in LocalStorage
            let submissions = JSON.parse(localStorage.getItem('contactSubmissions')) || [];
            submissions.push(formData);
            localStorage.setItem('contactSubmissions', JSON.stringify(submissions));

            alert('تم استلام رسالتك بنجاح! سنتواصل معك قريباً.');

            // Clear form fields
            nameInput.value = '';
            emailInput.value = '';

            console.log('Form Data Submitted:', formData);
        });
    }

    // Add a 'Scroll to Top' button
    const createScrollToTopButton = () => {
        const button = document.createElement('button');
        button.textContent = '▲';
        button.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            background-color: #0d6efd;
            color: white;
            border: none;
            border-radius: 50%;
            width: 40px;
            height: 40px;
            font-size: 1.5rem;
            cursor: pointer;
            display: none; /* Hidden by default */
            z-index: 1000;
            box-shadow: 0 2px 5px rgba(0,0,0,0.2);
            transition: background-color 0.3s;
        `;
        document.body.appendChild(button);

        button.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });

        window.addEventListener('scroll', () => {
            if (window.scrollY > 200) { // Show button after scrolling 200px
                button.style.display = 'block';
            } else {
                button.style.display = 'none';
            }
        });

        button.addEventListener('mouseenter', () => {
            button.style.backgroundColor = '#0a58ca';
        });

        button.addEventListener('mouseleave', () => {
            button.style.backgroundColor = '#0d6efd';
        });
    };

    createScrollToTopButton();
});

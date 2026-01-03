
// 1. تعريف الكانفاس والمتغيرات الأساسية (مرة واحدة فقط)
const canvas = new fabric.Canvas('mainCanvas');
// 1. تعريف الكانفاس والمتغيرات الأساسية


// 2. دالة تحميل الشهادة الافتراضية (تم تحسينها)
function loadDefaultCertificate() {
    const defaultImageUrl = '20.jpg'; // تأكد أن الملف موجود في نفس مجلد الـ HTML

    fabric.Image.fromURL(defaultImageUrl, function(img, isError) {
        if (isError) {
            console.error("خطأ: لم يتم العثور على ملف 20.png. تأكد من وجوده بجانب ملف index.html");
            // اختياري: تعيين لون خلفية إذا فشل التحميل لكي لا يظل الكانفاس فارغاً
            canvas.setBackgroundColor('#f8f9fa', canvas.renderAll.bind(canvas));
            return;
        }
        setupBackground(img);
        console.log("تم تحميل الشهادة الافتراضية بنجاح.");
    }, { crossOrigin: 'anonymous' });
}

// تشغيل التحميل فوراً عند جاهزية الصفحة
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadDefaultCertificate);
} else {
    loadDefaultCertificate();
}

// دالة ضبط الخلفية
function setupBackground(img) {
    img.set({
        scaleX: canvas.width / img.width,
        scaleY: canvas.height / img.height,
        selectable: false,
        evented: false
    });
    canvas.setBackgroundImage(img, canvas.renderAll.bind(canvas));
    backgroundImage = img;
}
let nameObj = null;
let watermarkObj = null;
let mainLogoObj = null;
let frameObj = null;

// دعم اللمس للهواتف
canvas.allowTouchScrolling = true;

// 2. تحديث الاسم واللون تلقائياً
function updatePreview() {
    const textValue = document.getElementById('nameInput').value;
    const textColor = document.getElementById('textColorPicker').value;

    if (nameObj) {
        nameObj.set({ text: textValue, fill: textColor });
    } else if (textValue) {
        nameObj = new fabric.IText(textValue, {
            left: canvas.width / 2,
            top: canvas.height / 2,
            fill: textColor,
            fontSize: 60,
            originX: 'center',
            originY: 'center',
            fontFamily: 'Arial'
        });
        canvas.add(nameObj);
    }
    canvas.renderAll();
}

// 3. رفع صورة الشهادة الأساسية (الخلفية)
document.getElementById('bgLoader').onchange = function(e) {
    if (!e.target.files[0]) return;
    const reader = new FileReader();
    reader.onload = function(f) {
        fabric.Image.fromURL(f.target.result, function(img) {
            img.set({
                scaleX: canvas.width / img.width,
                scaleY: canvas.height / img.height
            });
            canvas.setBackgroundImage(img, canvas.renderAll.bind(canvas));
        });
    };
    reader.readAsDataURL(e.target.files[0]);
};

// 4. إضافة العلامة المائية (شفافة في الخلف)
function addWatermark() {
    const file = document.getElementById('logoLoader').files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(f) {
        if (watermarkObj) canvas.remove(watermarkObj);
        fabric.Image.fromURL(f.target.result, function(img) {
            watermarkObj = img;
            img.set({ 
                left: canvas.width/2, 
                top: canvas.height/2, 
                originX: 'center', 
                originY: 'center', 
                opacity: 0.3 
            });
            img.scaleToWidth(250);
            canvas.add(img);
            img.sendToBack();
            canvas.renderAll();
        });
    };
    reader.readAsDataURL(file);
}

// 5. إضافة اللوجو (واضح وقابل للتحريك)
function addMainLogo() {
    const file = document.getElementById('mainLogoLoader').files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(f) {
        if (mainLogoObj) canvas.remove(mainLogoObj);
        fabric.Image.fromURL(f.target.result, function(img) {
            mainLogoObj = img;
            img.set({ left: 150, top: 150, originX: 'center', originY: 'center' });
            img.scaleToWidth(120);
            canvas.add(img);
            canvas.setActiveObject(img);
            canvas.renderAll();
        });
    };
    reader.readAsDataURL(file);
}

// 6. التحكم في القائمة المنسدلة المخصصة للإطارات
function toggleDropdown() {
    const options = document.getElementById('frameOptions');
    if (options) options.classList.toggle('active');
}

function applyFrame(frameUrl) {
    // إغلاق القائمة
    const options = document.getElementById('frameOptions');
    if (options) options.classList.remove('active');
    document.getElementById('frameOptions').classList.remove('active');

    if (!frameUrl) {
        if (frameObj) { canvas.remove(frameObj); frameObj = null; }
        canvas.renderAll();
        return;
    }

    fabric.Image.fromURL(frameUrl, function(img) {
        if (frameObj) canvas.remove(frameObj);
        frameObj = img;
        img.set({
            left: 0, top: 0,
            selectable: false,
            evented: false,
            scaleX: canvas.width / img.width,
            scaleY: canvas.height / img.height
        });
        canvas.add(img);
        img.bringToFront();
        canvas.renderAll();
    }, { crossOrigin: 'anonymous' });
}

// 7. تحميل الشهادة بصيغة PDF
async function downloadPDF() {
    const btn = document.querySelector('.btn-pdf');
    const originalText = btn.innerHTML;
    
    try {
        // تغيير شكل الزر أثناء المعالجة
        btn.innerHTML = "⏳ جاري التحميل...";
        btn.style.opacity = "0.7";
        btn.style.pointerEvents = "none";

        const { jsPDF } = window.jspdf;
        const dataURL = canvas.toDataURL({
            format: 'png',
            quality: 1,
            multiplier: 2
        });

        const pdf = new jsPDF({
            orientation: 'landscape',
            unit: 'px',
            format: [1123, 794]
        });

        pdf.addImage(dataURL, 'PNG', 0, 0, 1123, 794);
        pdf.save("certificate_final.pdf");

        // إعادة الزر لحالته الطبيعية
        setTimeout(() => {
            btn.innerHTML = originalText;
            btn.style.opacity = "1";
            btn.style.pointerEvents = "auto";
        }, 1000);

    } catch (err) {
        btn.innerHTML = originalText;
        btn.style.opacity = "1";
        btn.style.pointerEvents = "auto";
        console.error(err);
    }
}

// إغلاق القائمة عند الضغط في الخارج
window.onclick = function(event) {
    if (!event.target.matches('.selected-item')) {
        const dropdowns = document.getElementsByClassName("dropdown-options");
        for (let i = 0; i < dropdowns.length; i++) {
            dropdowns[i].classList.remove('active');
        }
    }
};
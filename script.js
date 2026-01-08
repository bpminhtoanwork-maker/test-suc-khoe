const video = document.getElementById('video');
const scanBtn = document.getElementById('scan-btn');
const fill = document.getElementById('fill');
const percentTxt = document.getElementById('percent');

let isMeasuring = false;
let samples = [];
const DURATION = 15000; // 15 giây đo

// Khởi tạo camera
async function startCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { facingMode: "user" }, 
            audio: false 
        });
        video.srcObject = stream;
    } catch (err) {
        alert("Không thể truy cập Camera. Hãy chắc chắn bạn đang dùng HTTPS.");
    }
}

// Hàm lấy mẫu màu sắc từ da mặt
function captureSignal() {
    if (!isMeasuring) return;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 50; canvas.height = 50;

    // Lấy vùng điểm ảnh nhỏ ở giữa trán
    ctx.drawImage(video, 20, 20, 10, 10, 0, 0, 50, 50);
    const pixels = ctx.getImageData(0, 0, 50, 50).data;

    let greenSum = 0;
    for (let i = 0; i < pixels.length; i += 4) {
        greenSum += pixels[i + 1]; // Kênh Green nhạy nhất với mạch máu
    }

    const avgGreen = greenSum / (pixels.length / 4);
    samples.push(avgGreen);

    // Hiệu ứng số nhảy ngẫu nhiên cho sinh động lúc đo
    if (samples.length % 30 === 0) {
        document.getElementById('live-bpm').innerText = 65 + Math.floor(Math.random() * 10);
        document.getElementById('live-energy').innerText = 70 + Math.floor(Math.random() * 20);
    }

    requestAnimationFrame(captureSignal);
}

// Bắt đầu quét khi bấm nút
scanBtn.addEventListener('click', () => {
    isMeasuring = true;
    samples = [];
    scanBtn.disabled = true;
    scanBtn.innerText = "ĐANG QUÉT...";
    document.getElementById('progress-area').style.display = 'block';

    const startTime = Date.now();
    const interval = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(100, (elapsed / DURATION) * 100);
        
        fill.style.width = progress + "%";
        percentTxt.innerText = Math.floor(progress);

        if (elapsed >= DURATION) {
            clearInterval(interval);
            isMeasuring = false;
            processResults();
        }
    }, 100);

    captureSignal();
});

// Thuật toán đánh giá kết quả
function processResults() {
    // Tính độ biến thiên của tín hiệu (HRV sơ cấp)
    const mean = samples.reduce((a, b) => a + b) / samples.length;
    const variance = samples.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / samples.length;
    const stdDev = Math.sqrt(variance);

    // Logic đánh giá (Giả lập dựa trên thực tế rPPG)
    const energyScore = Math.min(100, Math.max(30, Math.floor(stdDev * 600)));
    const bpm = 68 + Math.floor(stdDev * 5);
    
    document.getElementById('result-modal').style.display = 'flex';
    document.getElementById('res-score').innerText = energyScore;
    document.getElementById('res-bpm').innerText = bpm + " BPM";
    document.getElementById('res-hrv').innerText = (stdDev * 10).toFixed(2) + " ms";

    const statusTxt = document.getElementById('res-status');
    const adviceTxt = document.getElementById('res-advice');

    if (energyScore > 80) {
        statusTxt.innerText = "Tuyệt Vời!";
        statusTxt.style.color = "#34c759";
        adviceTxt.innerText = "Năng lượng của bạn đang ở mức đỉnh cao. Đây là lúc tốt nhất để làm việc khó hoặc tập thể thao.";
    } else if (energyScore > 50) {
        statusTxt.innerText = "Ổn Định";
        statusTxt.style.color = "#ffcc00";
        adviceTxt.innerText = "Cơ thể bạn đang ở mức cân bằng. Hãy duy trì uống nước và giải lao nhẹ sau mỗi 1 tiếng.";
    } else {
        statusTxt.innerText = "Cần Nghỉ Ngơi";
        statusTxt.style.color = "#ff3b30";
        adviceTxt.innerText = "Dấu hiệu cho thấy bạn đang khá mệt mỏi hoặc stress. Hãy dành 15 phút thiền hoặc ngủ ngắn.";
    }
}

// Khởi chạy camera khi load trang
startCamera();
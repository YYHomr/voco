let currentFiles = [];

async function sendMessage() {
    const input = document.getElementById("userInput");
    const btn = document.getElementById("sendBtn");
    const chat = document.getElementById("chatContainer");
    const loader = document.getElementById("loadingOverlay");
    const message = input.value.trim();

    if (!message) return;

    // Add user message
    const userMsg = document.createElement('div');
    userMsg.className = 'message user';
    userMsg.innerText = message;
    chat.appendChild(userMsg);
    chat.scrollTop = chat.scrollHeight;

    input.value = "";
    input.disabled = true;
    btn.disabled = true;
    loader.style.display = 'flex';

    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message })
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Server error (${response.status}): ${errorText.substring(0, 100)}`);
        }

        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
            const text = await response.text();
            throw new Error(`Expected JSON but got ${contentType || 'text'}: ${text.substring(0, 100)}`);
        }

        const data = await response.json();
        console.log("API Response:", data);

        if (data.error) {
            const aiMsg = document.createElement('div');
            aiMsg.className = 'message ai';
            aiMsg.innerText = "Error: " + data.error;
            chat.appendChild(aiMsg);
            return;
        }
        if (data.files && data.files.length > 0) {
            currentFiles = data.files;
            renderFileTree(data.files);
            document.getElementById("downloadBtn").style.display = 'flex';

            const aiMsg = document.createElement('div');
            aiMsg.className = 'message ai';
            aiMsg.innerText = data.explanation || "I've generated the files for you.";
            chat.appendChild(aiMsg);
        } else {
            const aiMsg = document.createElement('div');
            aiMsg.className = 'message ai';
            aiMsg.innerText = data.explanation || "Sorry, I couldn't generate the files.";
            chat.appendChild(aiMsg);
        }
    } catch (err) {
        console.error("Fetch Error:", err);
        const aiMsg = document.createElement('div');
        aiMsg.className = 'message ai';
        aiMsg.innerText = "Failed to connect to the server. Please check your internet and Vercel logs.";
        chat.appendChild(aiMsg);
    } finally {
        input.disabled = false;
        btn.disabled = false;
        loader.style.display = 'none';
        chat.scrollTop = chat.scrollHeight;
    }
}

function renderFileTree(files) {
    const list = document.getElementById("fileList");
    list.innerHTML = "";
    files.forEach((file, index) => {
        const item = document.createElement('div');
        item.className = 'file-item';
        item.innerHTML = `<i class="fa-regular fa-file-code"></i> ${file.path}`;
        item.onclick = () => {
            document.querySelectorAll('.file-item').forEach(el => el.classList.remove('active'));
            item.classList.add('active');
            document.getElementById("codeDisplay").innerText = file.content;
        };
        list.appendChild(item);
        if (index === 0) item.click();
    });
}

async function downloadZip() {
    if (currentFiles.length === 0) return;

    const response = await fetch('/api/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ files: currentFiles })
    });

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'generated-app.zip';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    const sendBtn = document.getElementById("sendBtn");
    const downloadBtn = document.getElementById("downloadBtn");
    const userInput = document.getElementById("userInput");

    if (sendBtn) {
        sendBtn.addEventListener('click', sendMessage);
    }

    if (downloadBtn) {
        downloadBtn.addEventListener('click', downloadZip);
    }

    if (userInput) {
        userInput.addEventListener("keypress", (e) => {
            if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });
    }
});

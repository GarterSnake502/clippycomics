const API_URL = "https://cc-comments-api.trouttrifle.workers.dev";
// Post a comment
async function postComment(comic, name, message, parent = null, image = null) {
    const response = await fetch(`${API_URL}/comments`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ comic, name, message, parent, image })
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error || "Failed to post comment");
    }

    ee('commentstatus').innerText = "";
    return result;
}
// Retrieve comments
async function getComments(comic, minid = null, maxid = null) {
    let url = `${API_URL}/comments?comic=${encodeURIComponent(comic)}`;
    if (minid !== null) url += `&minid=${encodeURIComponent(minid)}`;
    if (maxid !== null) url += `&maxid=${encodeURIComponent(maxid)}`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Failed to load comments");
    }

    return await response.json();
}
// Retrieve all comments, regardless of comic (recent.html)
async function getAllComments(minid = null, maxid = null) {
    let url = `${API_URL}/comments?`;
    if (minid !== null) url += `&minid=${encodeURIComponent(minid)}`;
    if (maxid !== null) url += `&maxid=${encodeURIComponent(maxid)}`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Failed to load comments");
    }

    return await response.json();
}
// --- Images --- //
// shrinks to 1600px max and converts to JPEG (also strips GPS data); GIFs are left alone
async function shrinkImage(file) {
    if (file.type === 'image/gif') { // converting would lose the animation
        if (file.size > 5 * 1000 * 1000) throw new Error('GIFs must be under 5 MB');
        return file;
    }
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    context.fillStyle = 'white'; // JPEG has no transparency
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.8));
    if (!blob) throw new Error('Could not process image');
    return blob;
}
// uploads an image and returns its name; asks for the password the first time
async function uploadImage(file) {
    const blob = await shrinkImage(file);
    const password = localStorage.getItem('uploadpassword') || prompt('To prevent spam, a password has been set for image uploads. Please enter the image upload password, or ask the site owner for it.');
    if (!password) throw new Error('An upload password is needed for images');

    const response = await fetch(`${API_URL}/images`, {
        method: 'POST',
        headers: { 'Content-Type': blob.type, 'X-Upload-Password': password },
        body: blob
    });
    if (response.status === 401) localStorage.removeItem('uploadpassword'); // ask again next time
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Failed to upload image');

    localStorage.setItem('uploadpassword', password);
    return result.image;
}
// creates the image shown inside a comment bubble
function createCommentImage(name) {
    const img = document.createElement('img');
    img.className = 'commentimage';
    img.src = `${API_URL}/images/${name}`;
    img.alt = 'Attached image';
    return img;
}

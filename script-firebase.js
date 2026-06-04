import { auth, googleProvider } from './firebase-config.js';
import { signInWithPopup, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
    createUserProfile,
    getUserProfile,
    updateUserProfile,
    createPost,
    getPosts,
    getUserPosts,
    deletePost,
    likePost,
    unlikePost,
    addComment,
    getComments,
    deleteComment,
    sendMessage,
    getMessages,
    getConversations,
    submitVerificationRequest,
    getVerificationRequests,
    approveVerification,
    rejectVerification,
    grantGoldBadge,
    removeGoldBadge,
    uploadPostImage,
    uploadProfileImage,
    uploadVerificationImages,
    watchUserProfile,
    watchPosts
} from './firebase-service.js';

// ================= متغيرات الحالة =================
let users = {};
let posts = [];
let currentUser = null;
let selectedBase64Image = null;
let selectedBase64Avatar = null;
let selectedBase64VerificationImage = null;
let activeProfileUserId = null;
let currentActiveView = "feed";
let searchQuery = "";
let activeCommentsPostId = null;
let capturedFaces = [];
let faceVerificationStream = null;

// ================= تسجيل الدخول والمصادقة =================
async function simulateLogin(provider) {
    if (provider === 'Google') {
        try {
            const result = await signInWithPopup(auth, googleProvider);
            const user = result.user;
            
            // التحقق من وجود بيانات المستخدم
            let userProfile = await getUserProfile(user.uid);
            
            if (!userProfile) {
                // إنشاء ملف شخصي جديد
                await createUserProfile(user.uid, {
                    name: user.displayName || 'مستخدم جديد',
                    avatar: user.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
                    email: user.email,
                    bio: 'مرحباً بك في Flow-Afnan!',
                    isOnline: true
                });
                userProfile = await getUserProfile(user.uid);
            } else {
                // تحديث حالة الاتصال
                await updateUserProfile(user.uid, { isOnline: true });
            }
            
            currentUser = { id: user.uid, ...userProfile };
            showToast(`مرحباً بك ${user.displayName}!`);
            
            // إخفاء صفحة تسجيل الدخول
            const loginEl = document.getElementById('loginView');
            loginEl.classList.add('opacity-0', 'scale-95', 'pointer-events-none');
            
            setTimeout(() => {
                loginEl.classList.add('hidden');
                document.getElementById('mainHeader').classList.remove('hidden');
                document.getElementById('mainContentArea').classList.remove('hidden');
                loadPosts();
                showView('feed');
            }, 300);
            
        } catch (error) {
            console.error("Error during Google login:", error);
            showToast("فشل تسجيل الدخول: " + error.message);
        }
    } else {
        showToast("عذراً، تسجيل الدخول عبر " + provider + " غير مفعل حالياً.");
    }
}

// مراقبة حالة تسجيل الدخول
onAuthStateChanged(auth, async (user) => {
    if (user) {
        try {
            const userProfile = await getUserProfile(user.uid);
            currentUser = { id: user.uid, ...userProfile };
            
            const loginEl = document.getElementById('loginView');
            if (loginEl) {
                loginEl.classList.add('hidden');
                document.getElementById('mainHeader').classList.remove('hidden');
                document.getElementById('mainContentArea').classList.remove('hidden');
                loadPosts();
                showView('feed');
            }
        } catch (error) {
            console.error("Error loading user profile:", error);
        }
    }
});

async function logout() {
    try {
        if (currentUser) {
            await updateUserProfile(currentUser.id, { isOnline: false });
        }
        await signOut(auth);
        location.reload();
    } catch (error) {
        console.error("Error logging out:", error);
        showToast("خطأ في تسجيل الخروج");
    }
}

// ================= إدارة المنشورات =================
async function loadPosts() {
    try {
        posts = await getPosts();
        renderFeed();
    } catch (error) {
        console.error("Error loading posts:", error);
        showToast("خطأ في تحميل المنشورات");
    }
}

async function publishNewPost() {
    if (!currentUser) {
        showToast("يجب تسجيل الدخول أولاً");
        return;
    }
    
    const postContent = document.getElementById('newPostInput').value.trim();
    
    if (!postContent && !selectedBase64Image) {
        showToast("الرجاء كتابة نص أو إضافة صورة");
        return;
    }
    
    try {
        let imageFile = null;
        if (selectedBase64Image) {
            imageFile = base64ToFile(selectedBase64Image, 'post-image.jpg');
        }
        
        const newPost = await createPost(currentUser.id, {
            content: postContent
        }, imageFile);
        
        posts.unshift(newPost);
        renderFeed();
        
        document.getElementById('newPostInput').value = '';
        clearSelectedImage();
        showToast("✅ تم نشر المنشور بنجاح!");
        
    } catch (error) {
        console.error("Error publishing post:", error);
        showToast("خطأ في نشر المنشور");
    }
}

async function toggleLike(postId) {
    if (!currentUser) {
        showToast("يجب تسجيل الدخول أولاً");
        return;
    }
    
    try {
        const post = posts.find(p => p.id === postId);
        if (!post) return;
        
        if (post.likes && post.likes.includes(currentUser.id)) {
            await unlikePost(postId, currentUser.id);
            post.likes = post.likes.filter(id => id !== currentUser.id);
            post.likesCount = (post.likesCount || 1) - 1;
        } else {
            await likePost(postId, currentUser.id);
            post.likes = post.likes || [];
            post.likes.push(currentUser.id);
            post.likesCount = (post.likesCount || 0) + 1;
        }
        
        renderFeed();
    } catch (error) {
        console.error("Error toggling like:", error);
        showToast("خطأ في تحديث الإعجاب");
    }
}

// ================= إدارة التعليقات =================
async function submitNewComment() {
    if (!currentUser) {
        showToast("يجب تسجيل الدخول أولاً");
        return;
    }
    
    const commentInput = document.getElementById('commentInput');
    const commentText = commentInput.value.trim();
    
    if (!commentText) {
        showToast("الرجاء كتابة تعليق");
        return;
    }
    
    try {
        await addComment(activeCommentsPostId, currentUser.id, commentText);
        commentInput.value = '';
        
        // إعادة تحميل التعليقات
        const comments = await getComments(activeCommentsPostId);
        renderComments(comments);
        
        showToast("✅ تم إضافة التعليق!");
    } catch (error) {
        console.error("Error adding comment:", error);
        showToast("خطأ في إضافة التعليق");
    }
}

async function openCommentsModal(postId) {
    activeCommentsPostId = postId;
    
    try {
        const comments = await getComments(postId);
        renderComments(comments);
        toggleCommentsModal();
    } catch (error) {
        console.error("Error loading comments:", error);
        showToast("خطأ في تحميل التعليقات");
    }
}

// ================= إدارة الرسائل =================
async function sendChatMessage() {
    if (!currentUser) {
        showToast("يجب تسجيل الدخول أولاً");
        return;
    }
    
    const messageInput = document.getElementById('chatMessageInput');
    const messageText = messageInput.value.trim();
    
    if (!messageText) return;
    
    try {
        const receiverId = activeProfileUserId;
        await sendMessage(currentUser.id, receiverId, messageText);
        messageInput.value = '';
        
        // إعادة تحميل الرسائل
        loadChatMessages();
        showToast("✅ تم إرسال الرسالة!");
    } catch (error) {
        console.error("Error sending message:", error);
        showToast("خطأ في إرسال الرسالة");
    }
}

async function loadChatMessages() {
    if (!currentUser || !activeProfileUserId) return;
    
    try {
        getMessages(currentUser.id, activeProfileUserId, (messages) => {
            renderChatMessages(messages);
        });
    } catch (error) {
        console.error("Error loading messages:", error);
    }
}

// ================= إدارة الملف الشخصي =================
async function saveProfileChanges() {
    if (!currentUser) return;
    
    try {
        const name = document.getElementById('editProfileNameInput').value.trim();
        const bio = document.getElementById('editProfileBioInput').value.trim();
        
        if (!name) {
            showToast("الاسم مطلوب");
            return;
        }
        
        let avatarUrl = currentUser.avatar;
        if (selectedBase64Avatar) {
            const avatarFile = base64ToFile(selectedBase64Avatar, 'avatar.jpg');
            avatarUrl = await uploadProfileImage(currentUser.id, avatarFile);
        }
        
        await updateUserProfile(currentUser.id, {
            name: name,
            bio: bio,
            avatar: avatarUrl
        });
        
        currentUser = { ...currentUser, name, bio, avatar: avatarUrl };
        showToast("✅ تم تحديث الملف الشخصي!");
        toggleEditProfileModal();
        
    } catch (error) {
        console.error("Error saving profile:", error);
        showToast("خطأ في حفظ الملف الشخصي");
    }
}

// ================= نظام التحقق بالوجه =================
async function submitFaceVerification() {
    if (capturedFaces.length < 2) {
        showToast('يرجى التقاط صورتين من وجهك!');
        return;
    }
    
    try {
        // تحويل الصور إلى ملفات ورفعها
        const imageFiles = capturedFaces.map((base64, index) => 
            base64ToFile(base64, `face_${index}.jpg`)
        );
        
        const uploadedUrls = await uploadVerificationImages(currentUser.id, imageFiles);
        
        // إرسال طلب التحقق
        await submitVerificationRequest(currentUser.id, uploadedUrls);
        
        showToast('✅ تم إرسال طلب التحقق! سيتم مراجعته قريباً.');
        closeFaceVerificationModal();
        
    } catch (error) {
        console.error("Error submitting verification:", error);
        showToast("خطأ في إرسال طلب التحقق");
    }
}

// ================= دوال مساعدة =================
function base64ToFile(base64String, fileName) {
    const arr = base64String.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], fileName, { type: mime });
}

function showToast(message) {
    // Implementation of toast notification
    console.log(message);
    // You can add a visual toast here
}

// ================= تصدير الدوال =================
window.simulateLogin = simulateLogin;
window.logout = logout;
window.publishNewPost = publishNewPost;
window.toggleLike = toggleLike;
window.submitNewComment = submitNewComment;
window.openCommentsModal = openCommentsModal;
window.sendChatMessage = sendChatMessage;
window.saveProfileChanges = saveProfileChanges;
window.submitFaceVerification = submitFaceVerification;
window.showView = showView;
window.toggleSearchBar = toggleSearchBar;
window.filterPosts = filterPosts;
window.showProfileView = showProfileView;
window.showMyProfile = showMyProfile;
window.handleImageSelection = handleImageSelection;
window.clearSelectedImage = clearSelectedImage;
window.toggleCommentsModal = toggleCommentsModal;
window.openFullPageChat = openFullPageChat;
window.exitChatView = exitChatView;
window.handleChatEnter = handleChatEnter;
window.toggleEditProfileModal = toggleEditProfileModal;
window.openEditProfileModal = openEditProfileModal;
window.handleAvatarSelection = handleAvatarSelection;
window.resetAvatarTimer = resetAvatarTimer;
window.reportUserAction = reportUserAction;
window.requestVerification = requestVerification;
window.viewFullImage = viewFullImage;
window.openFaceVerificationModal = openFaceVerificationModal;
window.closeFaceVerificationModal = closeFaceVerificationModal;

// ================= دوال الواجهة =================
function showView(viewName) {
    currentActiveView = viewName;
    // Implementation of view switching
}

function toggleSearchBar() {
    // Implementation
}

function filterPosts() {
    // Implementation
}

function showProfileView(userId) {
    activeProfileUserId = userId;
    // Implementation
}

function showMyProfile() {
    if (currentUser) {
        showProfileView(currentUser.id);
    }
}

function handleImageSelection(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            selectedBase64Image = e.target.result;
        };
        reader.readAsDataURL(file);
    }
}

function clearSelectedImage() {
    selectedBase64Image = null;
}

function toggleCommentsModal() {
    // Implementation
}

function openFullPageChat(userId) {
    activeProfileUserId = userId;
    loadChatMessages();
}

function exitChatView() {
    activeProfileUserId = null;
}

function handleChatEnter(event) {
    if (event.key === 'Enter') {
        sendChatMessage();
    }
}

function toggleEditProfileModal() {
    // Implementation
}

function openEditProfileModal() {
    toggleEditProfileModal();
}

function handleAvatarSelection(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            selectedBase64Avatar = e.target.result;
        };
        reader.readAsDataURL(file);
    }
}

function resetAvatarTimer() {
    // Implementation
}

function reportUserAction() {
    showToast("تم إرسال التقرير إلى فريق الدعم. شكراً لك!");
}

function requestVerification() {
    openFaceVerificationModal();
}

function viewFullImage(imageUrl) {
    showToast("عرض الصورة بحجم كامل");
}

async function openFaceVerificationModal() {
    const modal = document.getElementById('faceVerificationModal');
    const innerDiv = modal.querySelector('div');
    
    modal.classList.remove('pointer-events-none');
    modal.classList.add('opacity-100');
    innerDiv.classList.remove('translate-y-full');
    innerDiv.classList.add('translate-y-0');
    
    capturedFaces = [];
    await startFaceVerificationCamera();
}

function closeFaceVerificationModal() {
    const modal = document.getElementById('faceVerificationModal');
    const innerDiv = modal.querySelector('div');
    
    modal.classList.add('pointer-events-none');
    modal.classList.remove('opacity-100');
    innerDiv.classList.remove('translate-y-0');
    innerDiv.classList.add('translate-y-full');
    
    stopFaceVerificationCamera();
    capturedFaces = [];
    document.getElementById('capturedFacesContainer').classList.add('hidden');
    document.getElementById('submitVerificationBtn').disabled = true;
}

async function startFaceVerificationCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }
        });
        
        const video = document.getElementById('faceVerificationVideo');
        video.srcObject = stream;
        faceVerificationStream = stream;
        
        // Load face-api models
        await Promise.all([
            faceapi.nets.tinyFaceDetector.loadFromUri('https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/'),
            faceapi.nets.faceLandmark68Net.loadFromUri('https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/'),
            faceapi.nets.faceExpressionNet.loadFromUri('https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/')
        ]);
        
        detectAndCaptureFaces();
    } catch (error) {
        console.error('Error accessing camera:', error);
        showToast('خطأ: لا يمكن الوصول إلى الكاميرا. تأكد من السماح بالوصول.');
    }
}

function stopFaceVerificationCamera() {
    if (faceVerificationStream) {
        faceVerificationStream.getTracks().forEach(track => track.stop());
        faceVerificationStream = null;
    }
}

async function detectAndCaptureFaces() {
    const video = document.getElementById('faceVerificationVideo');
    
    const detectFace = async () => {
        if (!video.srcObject) return;
        
        try {
            const detection = await faceapi.detectSingleFace(video, new faceapi.TinyFaceDetectorOptions());
            
            if (detection && capturedFaces.length < 2) {
                const canvas = document.createElement('canvas');
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(video, 0, 0);
                
                const faceImage = canvas.toDataURL('image/jpeg');
                capturedFaces.push(faceImage);
                
                updateFaceVerificationUI();
                
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        } catch (error) {
            console.error('Error detecting face:', error);
        }
        
        if (capturedFaces.length < 2 && faceVerificationStream) {
            requestAnimationFrame(detectFace);
        }
    };
    
    detectFace();
}

function updateFaceVerificationUI() {
    const count = capturedFaces.length;
    document.getElementById('progressText').innerText = count + '/2';
    document.getElementById('progressBar').style.width = (count / 2) * 100 + '%';
    
    if (count > 0) {
        document.getElementById('capturedFacesContainer').classList.remove('hidden');
        if (count >= 1) {
            document.getElementById('capturedFace1').src = capturedFaces[0];
        }
        if (count >= 2) {
            document.getElementById('capturedFace2').src = capturedFaces[1];
            document.getElementById('submitVerificationBtn').disabled = false;
        }
    }
}

function renderFeed() {
    // Implementation of feed rendering
    console.log("Rendering feed with", posts.length, "posts");
}

function renderComments(comments) {
    // Implementation of comments rendering
    console.log("Rendering", comments.length, "comments");
}

function renderChatMessages(messages) {
    // Implementation of chat rendering
    console.log("Rendering", messages.length, "messages");
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    console.log("Firebase integration initialized");
});

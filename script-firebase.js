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
let posts = [];
let currentUser = null;
let selectedBase64Image = null;
let selectedBase64Avatar = null;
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
            
            let userProfile = await getUserProfile(user.uid);
            
            if (!userProfile) {
                await createUserProfile(user.uid, {
                    name: user.displayName || 'مستخدم جديد',
                    avatar: user.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
                    email: user.email,
                    bio: 'مرحباً بك في Flow-Afnan!',
                    isOnline: true
                });
                userProfile = await getUserProfile(user.uid);
            } else {
                await updateUserProfile(user.uid, { isOnline: true });
            }
            
            currentUser = { id: user.uid, ...userProfile };
            showToast(`مرحباً بك ${user.displayName}!`);
            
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
    }
}

// ================= إدارة الواجهة والمنشورات =================
async function loadPosts() {
    try {
        posts = await getPosts();
        renderFeed();
    } catch (error) {
        console.error("Error loading posts:", error);
    }
}

function showView(viewName) {
    const views = ['feed', 'explore', 'notifications', 'profile', 'publish', 'chat'];
    views.forEach(v => {
        const el = document.getElementById(v + 'View');
        if (el) el.classList.add('hidden');
    });

    const targetView = document.getElementById(viewName + 'View');
    if (targetView) targetView.classList.remove('hidden');
    
    currentActiveView = viewName;
    if (viewName === 'feed') loadPosts();
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
    lucide.createIcons();
}

function renderFeed() {
    const feedContainer = document.getElementById('feedView');
    if (!feedContainer) return;
    feedContainer.innerHTML = '';

    let filtered = posts;
    if (searchQuery) {
        filtered = posts.filter(p => p.content.toLowerCase().includes(searchQuery));
    }

    if (filtered.length === 0) {
        feedContainer.innerHTML = '<div class="text-center py-20 text-neutral-400"><p>لا توجد منشورات حالياً.</p></div>';
        return;
    }

    filtered.forEach(post => {
        feedContainer.insertAdjacentHTML('beforeend', createPostCardHTML(post));
    });
    lucide.createIcons();
}

function createPostCardHTML(post) {
    const user = post.user || { name: 'مستخدم', avatar: 'https://via.placeholder.com/150' };
    const isLiked = post.likes && currentUser && post.likes.includes(currentUser.id);
    
    let verifiedIcon = '';
    if (user.hasGoldBadge) verifiedIcon = '<img src="gold_badge.png" class="w-4 h-4 inline-block">';
    else if (user.isVerified) verifiedIcon = '<img src="blue_badge.png" class="w-4 h-4 inline-block">';

    const imageHTML = post.imageUrl ? `
        <div class="mt-3 overflow-hidden rounded-2xl bg-neutral-50 max-h-72">
            <img src="${post.imageUrl}" class="w-full h-full object-cover max-h-72 cursor-pointer" onclick="viewFullImage('${post.imageUrl}')">
        </div>` : '';

    return `
        <article class="bg-white border-b border-neutral-100 pb-5 pt-2 flex flex-col">
            <div class="flex items-center justify-between px-4">
                <div class="flex items-center gap-3">
                    <img src="${user.avatar}" class="w-11 h-11 rounded-full object-cover cursor-pointer" onclick="showProfileView('${post.userId}')">
                    <div>
                        <div class="flex items-center gap-1 cursor-pointer" onclick="showProfileView('${post.userId}')">
                            <span class="font-extrabold text-xs text-neutral-900">${user.name}</span>
                            ${verifiedIcon}
                        </div>
                        <span class="text-[9px] text-neutral-400 font-semibold">منذ قليل</span>
                    </div>
                </div>
            </div>
            <div class="mt-3 px-4 text-neutral-800 text-xs leading-relaxed whitespace-pre-line font-medium">${post.content}</div>
            ${imageHTML}
            <div class="flex items-center gap-6 mt-4 pt-1.5 px-4 text-neutral-500 border-t border-neutral-50">
                <button onclick="toggleLike('${post.id}')" class="flex items-center gap-1.5 hover:text-neutral-900 transition-all">
                    <i data-lucide="heart" class="w-4.5 h-4.5 ${isLiked ? 'fill-red-500 text-red-500' : ''}"></i>
                    <span class="text-[11px] font-bold">${post.likesCount || 0}</span>
                </button>
                <button onclick="openCommentsModal('${post.id}')" class="flex items-center gap-1.5 hover:text-neutral-900 transition-all">
                    <i data-lucide="message-circle" class="w-4.5 h-4.5"></i>
                    <span class="text-[11px] font-bold">${post.commentsCount || 0}</span>
                </button>
            </div>
        </article>
    `;
}

// ================= التفاعل مع المنشورات =================
async function toggleLike(postId) {
    if (!currentUser) return showToast("يجب تسجيل الدخول");
    try {
        const post = posts.find(p => p.id === postId);
        if (post.likes && post.likes.includes(currentUser.id)) {
            await unlikePost(postId, currentUser.id);
        } else {
            await likePost(postId, currentUser.id);
        }
        loadPosts();
    } catch (error) { console.error(error); }
}

async function publishNewPost() {
    const content = document.getElementById('newPostContent').value.trim();
    if (!content && !selectedBase64Image) return showToast("اكتب شيئاً أولاً");
    
    try {
        let imageFile = null;
        if (selectedBase64Image) {
            const res = await fetch(selectedBase64Image);
            const blob = await res.blob();
            imageFile = new File([blob], "post.jpg", { type: "image/jpeg" });
        }
        
        await createPost(currentUser.id, { content }, imageFile);
        document.getElementById('newPostContent').value = '';
        clearSelectedImage();
        showToast("تم النشر بنجاح!");
        showView('feed');
    } catch (error) { console.error(error); }
}

// ================= الملف الشخصي =================
async function showProfileView(userId) {
    activeProfileUserId = userId;
    const user = await getUserProfile(userId);
    if (!user) return;

    showView('profile');
    document.getElementById('profileUserAvatar').src = user.avatar;
    document.getElementById('profileUserName').innerText = user.name;
    document.getElementById('profileUserBio').innerText = user.bio || "لا توجد نبذة.";
    
    const verifiedBadge = document.getElementById('profileUserVerifiedBadge');
    verifiedBadge.innerHTML = '';
    if (user.hasGoldBadge) verifiedBadge.innerHTML = '<img src="gold_badge.png" class="w-6 h-6">';
    else if (user.isVerified) verifiedBadge.innerHTML = '<img src="blue_badge.png" class="w-6 h-6">';

    const userPosts = await getUserPosts(userId);
    const container = document.getElementById('profileUserPosts');
    container.innerHTML = userPosts.map(post => createPostCardHTML({...post, user})).join('');
    lucide.createIcons();
}

function showMyProfile() {
    if (currentUser) showProfileView(currentUser.id);
}

// ================= دوال مساعدة وإضافية =================
function showToast(message) {
    const toast = document.getElementById('toastNotification');
    const toastMsg = document.getElementById('toastMessage');
    if (!toast || !toastMsg) return;
    toastMsg.innerText = message;
    toast.classList.remove('opacity-0', 'pointer-events-none');
    toast.classList.add('opacity-100');
    setTimeout(() => {
        toast.classList.remove('opacity-100');
        toast.classList.add('opacity-0', 'pointer-events-none');
    }, 3000);
}

function handleImageSelection(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            selectedBase64Image = e.target.result;
            const preview = document.getElementById('imagePreview');
            if (preview) {
                preview.src = selectedBase64Image;
                document.getElementById('imagePreviewContainer').classList.remove('hidden');
            }
        };
        reader.readAsDataURL(file);
    }
}

function clearSelectedImage() {
    selectedBase64Image = null;
    const container = document.getElementById('imagePreviewContainer');
    if (container) container.classList.add('hidden');
}

// تصدير الدوال للنافذة
window.simulateLogin = simulateLogin;
window.logout = logout;
window.showView = showView;
window.showMyProfile = showMyProfile;
window.showProfileView = showProfileView;
window.publishNewPost = publishNewPost;
window.toggleLike = toggleLike;
window.handleImageSelection = handleImageSelection;
window.clearSelectedImage = clearSelectedImage;

// تهيئة عند التحميل
document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();
});

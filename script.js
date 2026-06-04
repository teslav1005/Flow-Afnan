import { db, storage, rtdb, auth, googleProvider } from './firebase-config.js';
import { signInWithPopup, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// ================= Data Management ================= 
const defaultUsers = {
    "user1": {
        id: "user1",
        name: "أحمد العتيبي",
        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
        bio: "مصمم واجهات المستخدم والتجارب الرقمية. أؤمن بأن البساطة هي الفخامة الحقيقية.",
        isVerified: true,
        isOnline: true
    },
    "user2": {
        id: "user2",
        name: "سارة المهدي",
        avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
        bio: "مهندسة برمجيات ومهتمة بالذكاء الاصطناعي والفلسفة الوجودية. أكتب هنا تدوينات سريعة.",
        isVerified: true,
        isOnline: false
    },
    "user3": {
        id: "user3",
        name: "خالد بن الوليد",
        avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
        bio: "باحث وكاتب في التاريخ القديم. أسعى لتبسيط العلوم والمعارف ونشرها بلغة عربية سلسة.",
        isVerified: false,
        isOnline: true
    },
    "currentUser": {
        id: "currentUser",
        name: "المستخدم الجديد",
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
        bio: "هذه نبذتك التعريفية الافتراضية على Flow-Afnan. يمكنك تعديلها فوراً بالضغط على زر التعديل!",
        isVerified: false, 
        isOnline: true,
        lastAvatarUpdate: 0 
    }
};

let users = JSON.parse(localStorage.getItem('platform_users')) || defaultUsers;

// قائمة المنشورات الافتراضية
const defaultPosts = [
    {
        id: "p1",
        userId: "user1",
        content: "التصميم البسيط ليس مجرد غياب الألوان أو التفاصيل، بل هو التركيز المطلق على ما هو ضروري لتسهيل حياة المستخدمين.",
        tags: ["#تصميم", "#فلسفة", "#واجهات"],
        image: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=600",
        likes: 24,
        liked: false,
        createdAt: "منذ ساعتين",
        comments: [
            { userId: "user2", name: "سارة المهدي", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150", text: "أتفق تماماً! البساطة هي قمة الفخامة." },
            { userId: "user3", name: "خالد بن الوليد", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150", text: "فلسفة رائعة جداً في التصميم وتطوير الواجهات." }
        ]
    },
    {
        id: "p2",
        userId: "user2",
        content: "اليوم أكملت تصميم أول واجهة تطبيق لي باستخدام تدرجات المونوكروم الأبيض والأسود والرمادي الفاتح.",
        tags: ["#برمجة", "#تطوير", "#مونوكروم"],
        image: null,
        likes: 12,
        liked: true,
        createdAt: "منذ 4 ساعات",
        comments: []
    },
    {
        id: "p3",
        userId: "user3",
        content: "الهدوء والتركيز الكامل هما الوقود الحقيقي للإبداع والابتكار والوصول لآفاق جديدة لم نكن نتخيلها يوماً.",
        tags: ["#تطوير_الذات", "#حياة"],
        image: "https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=600",
        likes: 8,
        liked: false,
        createdAt: "منذ يوم واحد",
        comments: [
            { userId: "user1", name: "أحمد العتيبي", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150", text: "كلمات توزن بالذهب يا صديقي." }
        ]
    }
];

let posts = JSON.parse(localStorage.getItem('platform_posts')) || defaultPosts;

// متغيرات الحالات والتحكم
let selectedBase64Image = null;
let selectedBase64Avatar = null;
let selectedBase64VerificationImage = null;
let activeProfileUserId = null;
let currentActiveView = "feed";
let searchQuery = "";
let activeCommentsPostId = null;

function saveDataToStorage() {
    // In a real application, this would interact with Firestore or Realtime Database
    // For now, we keep local storage for demonstration purposes.

    localStorage.setItem('platform_users', JSON.stringify(users));
    localStorage.setItem('platform_posts', JSON.stringify(posts));
}

// ================= محاكاة تسجيل الدخول وعرض المنصة ================= 
async function simulateLogin(provider) {
    if (provider === 'Google') {
        try {
            const result = await signInWithPopup(auth, googleProvider);
            const user = result.user;
            
            // تحديث بيانات المستخدم الحالي
            users.currentUser = {
                id: user.uid,
                name: user.displayName,
                avatar: user.photoURL,
                email: user.email,
                isVerified: false,
                isOnline: true,
                lastAvatarUpdate: 0
            };
            
            saveDataToStorage();
            showToast(`مرحباً بك ${user.displayName}!`);
            
            // إخفاء صفحة تسجيل الدخول وإظهار المنصة
            const loginEl = document.getElementById('loginView');
            loginEl.classList.add('opacity-0', 'scale-95', 'pointer-events-none');
            
            setTimeout(() => {
                loginEl.classList.add('hidden');
                document.getElementById('mainHeader').classList.remove('hidden');
                document.getElementById('mainContentArea').classList.remove('hidden');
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
onAuthStateChanged(auth, (user) => {
    if (user) {
        // المستخدم مسجل دخوله بالفعل
        users.currentUser = {
            id: user.uid,
            name: user.displayName,
            avatar: user.photoURL,
            email: user.email,
            isVerified: users[user.uid]?.isVerified || false,
            hasGoldBadge: users[user.uid]?.hasGoldBadge || false,
            isOnline: true,
            lastAvatarUpdate: users[user.uid]?.lastAvatarUpdate || 0
        };
        
        const loginEl = document.getElementById('loginView');
        loginEl.classList.add('hidden');
        document.getElementById('mainHeader').classList.remove('hidden');
        document.getElementById('mainContentArea').classList.remove('hidden');
        showView('feed');
    }
});

function logout() {
    signOut(auth).then(() => {
        location.reload();
    }).catch((error) => {
        showToast("خطأ في تسجيل الخروج");
    });
}

// ================= تبديل الصفحات بمرونة ================= 
function showView(viewName) {
    currentActiveView = viewName;
    
    const views = ['feedView', 'profileView', 'chatView', 'createPostView'];
    views.forEach(v => {
        const el = document.getElementById(v);
        el.classList.add('hidden');
        el.style.opacity = 0;
    });

    // إخفاء أو إظهار زر القلم العائم
    const fab = document.getElementById('floatingActionButton');
    if (viewName === 'feed' || viewName === 'profile') {
        fab.classList.remove('hidden');
    } else {
        fab.classList.add('hidden');
    }

    const targetView = document.getElementById(viewName + 'View');
    targetView.classList.remove('hidden');
    
    setTimeout(() => {
        targetView.style.opacity = 1;
    }, 50);

    if (viewName === 'feed') {
        renderFeed();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
    lucide.createIcons();
}

function toggleSearchBar() {
    const dropdown = document.getElementById('searchDropdown');
    if (dropdown.classList.contains('hidden')) {
        dropdown.classList.remove('hidden');
        document.getElementById('searchInput').focus();
    } else {
        dropdown.classList.add('hidden');
        document.getElementById('searchInput').value = "";
        searchQuery = "";
        renderFeed();
    }
}

function filterPosts() {
    searchQuery = document.getElementById('searchInput').value.trim().toLowerCase();
    renderFeed();
}

function showToast(message) {
    const toast = document.getElementById('toastNotification');
    const toastMsg = document.getElementById('toastMessage');
    toastMsg.innerText = message;
    
    toast.classList.remove('opacity-0', 'pointer-events-none');
    toast.classList.add('opacity-100');

    setTimeout(() => {
        toast.classList.remove('opacity-100');
        toast.classList.add('opacity-0', 'pointer-events-none');
    }, 3000);
}

// ================= استعراض بروفايل المستخدمين ================= 
function showProfileView(userId) {
    activeProfileUserId = userId;
    const user = users[userId];
    if (!user) return;

    // إغلاق مودال التعليقات إذا كان مفتوحاً
    toggleCommentsModal(false);

    showView('profile');

    document.getElementById('profileUserAvatar').src = user.avatar;
    document.getElementById('profileUserName').innerText = user.name;
    document.getElementById('profileUserBio').innerText = user.bio ? user.bio : "لا توجد نبذة تعريفية.";

    const verifiedBadge = document.getElementById('profileUserVerifiedBadge');
    verifiedBadge.innerHTML = '';
    if (user.hasGoldBadge) {
        verifiedBadge.innerHTML = `<img src="gold_badge.png" class="w-6 h-6" title="شارة ذهبية">`;
        verifiedBadge.classList.remove('hidden');
    } else if (user.isVerified) {
        verifiedBadge.innerHTML = `<img src="blue_badge.png" class="w-6 h-6" title="حساب موثق">`;
        verifiedBadge.classList.remove('hidden');
    } else {
        verifiedBadge.classList.add('hidden');
    }

    const statusDot = document.getElementById('profileUserStatusDot');
    const statusText = document.getElementById('profileUserStatusText');
    if (user.isOnline) {
        statusDot.className = "absolute bottom-1.5 left-1.5 w-5 h-5 rounded-full border-4 border-white bg-green-500 animate-pulse";
        statusText.innerText = "متصل الآن";
        statusText.className = "text-[10px] font-extrabold px-3 py-1 rounded-full bg-green-50 text-green-700";
    } else {
        statusDot.className = "absolute bottom-1.5 left-1.5 w-5 h-5 rounded-full border-4 border-white bg-neutral-300";
        statusText.innerText = "نشط منذ فترة";
        statusText.className = "text-[10px] font-extrabold px-3 py-1 rounded-full bg-neutral-100 text-neutral-500";
    }

    const otherControls = document.getElementById('otherUserControls');
    const userControls = document.getElementById('currentUserControls');
    const reqVerificationBtn = document.getElementById('requestVerificationBtn');

    if (userId === "currentUser") {
        otherControls.classList.add('hidden');
        userControls.classList.remove('hidden');
        if (user.isVerified) {
            reqVerificationBtn.classList.add('hidden');
        } else {
            reqVerificationBtn.classList.remove('hidden');
        }
    } else {
        otherControls.classList.remove('hidden');
        userControls.classList.add('hidden');
    }

    renderProfilePosts(userId);
}

function showMyProfile() {
    showProfileView("currentUser");
}

// ================= رندر وعرض المنشورات ================= 
function renderFeed() {
    const feedContainer = document.getElementById('feedView');
    feedContainer.innerHTML = '';

    let filtered = posts;
    if (searchQuery) {
        filtered = posts.filter(p => 
            p.content.toLowerCase().includes(searchQuery) || 
            p.tags.some(t => t.toLowerCase().includes(searchQuery))
        );
    }

    if (filtered.length === 0) {
        feedContainer.innerHTML = `
            <div class="text-center py-20 text-neutral-400">
                <i data-lucide="search" class="w-10 h-10 mx-auto stroke-[1.2] mb-3 text-neutral-300"></i>
                <p class="text-xs">لا توجد نتائج بحث متطابقة.</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }

    filtered.forEach(post => {
        const user = users[post.userId] || users['currentUser'];
        feedContainer.insertAdjacentHTML('beforeend', createPostCardHTML(post, user));
    });

    lucide.createIcons();
}

function renderProfilePosts(userId) {
    const container = document.getElementById('profileUserPosts');
    container.innerHTML = '';

    const userPosts = posts.filter(p => p.userId === userId);

    if (userPosts.length === 0) {
        container.innerHTML = `
            <div class="text-center py-12 text-neutral-400">
                <i data-lucide="pen-tool" class="w-8 h-8 mx-auto stroke-[1.2] mb-2 text-neutral-300"></i>
                <p class="text-[11px]">لا توجد أي منشورات منشورة لهذا المستخدم.</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }

    userPosts.forEach(post => {
        const user = users[post.userId];
        container.insertAdjacentHTML('beforeend', createPostCardHTML(post, user));
    });

    lucide.createIcons();
}

// ================= إنشاء كرت المنشور ================= 
function createPostCardHTML(post, user) {
    let tagsHTML = '';
    if (post.tags && post.tags.length > 0) {
        tagsHTML = `<div class="flex flex-wrap gap-1.5 mt-2.5">` + 
            post.tags.map(tag => `<span class="text-[10px] font-bold text-neutral-600 bg-neutral-100 hover:bg-neutral-200 transition-colors px-2.5 py-1 rounded-full cursor-pointer">${tag}</span>`).join('') + 
            `</div>`;
    }

    let imageHTML = '';
    if (post.image) {
        imageHTML = `
            <div class="mt-3 overflow-hidden rounded-2xl bg-neutral-50 max-h-72">
                <img src="${post.image}" alt="صورة المنشور" class="w-full h-full object-cover max-h-72 hover:scale-[1.01] transition-transform duration-300 cursor-pointer" onclick="viewFullImage('${post.image}')">
            </div>
        `;
    }

    let verifiedIcon = '';
    if (user.hasGoldBadge) {
        verifiedIcon = `<img src="gold_badge.png" class="w-4 h-4 inline-block" title="شارة ذهبية">`;
    } else if (user.isVerified) {
        verifiedIcon = `<img src="blue_badge.png" class="w-4 h-4 inline-block" title="حساب موثق">`;
    }
    const commentCount = post.comments ? post.comments.length : 0;

    return `
        <article class="bg-white border-b border-neutral-100 pb-5 pt-2 flex flex-col">
            <div class="flex items-center justify-between px-4">
                <div class="flex items-center gap-3">
                    <img src="${user.avatar}" alt="${user.name}" class="w-11 h-11 rounded-full object-cover cursor-pointer hover:ring-2 hover:ring-neutral-200 transition-all" onclick="showProfileView('${user.id}')">
                    <div>
                        <div class="flex items-center gap-1 cursor-pointer" onclick="showProfileView('${user.id}')">
                            <span class="font-extrabold text-xs text-neutral-900 hover:underline">${user.name}</span>
                            ${verifiedIcon}
                        </div>
                        <span class="text-[9px] text-neutral-400 font-semibold">${post.createdAt}</span>
                    </div>
                </div>
                <button class="p-1.5 hover:bg-neutral-50 rounded-full text-neutral-400 active:scale-90 transition-all">
                    <i data-lucide="more-horizontal" class="w-5 h-5"></i>
                </button>
            </div>

            <div class="mt-3 px-4 text-neutral-800 text-xs leading-relaxed whitespace-pre-line font-medium" dir="auto">
                ${post.content}
            </div>

            ${tagsHTML}
            ${imageHTML}

            <!-- أزرار الإجراءات والتفاعل -->
            <div class="flex items-center gap-6 mt-4 pt-1.5 px-4 text-neutral-500 border-t border-neutral-50">
                <button onclick="toggleLike('${post.id}')" class="flex items-center gap-1.5 hover:text-neutral-900 active:scale-95 transition-all group">
                    <i data-lucide="heart" class="w-4.5 h-4.5 ${post.liked ? 'fill-neutral-900 text-neutral-900' : 'group-hover:scale-110'}"></i>
                    <span class="text-[11px] font-bold">${post.likes}</span>
                </button>

                <button onclick="openCommentsModal('${post.id}')" class="flex items-center gap-1.5 hover:text-neutral-900 active:scale-95 transition-all">
                    <i data-lucide="message-circle" class="w-4.5 h-4.5"></i>
                    <span class="text-[11px] font-bold">${commentCount}</span>
                </button>

                <button class="flex items-center gap-1.5 hover:text-neutral-900 active:scale-95 transition-all" onclick="showToast('تم نسخ رابط المنشور!')">
                    <i data-lucide="share" class="w-4.5 h-4.5"></i>
                    <span class="text-[11px] font-bold">مشاركة</span>
                </button>
            </div>
        </article>
    `;
}

function toggleLike(postId) {
    const post = posts.find(p => p.id === postId);
    if (post) {
        if (post.liked) {
            post.likes--;
            post.liked = false;
        } else {
            post.likes++;
            post.liked = true;
        }
        saveDataToStorage();
        if (currentActiveView === 'feed') {
            renderFeed();
        } else {
            renderProfilePosts(activeProfileUserId);
        }
    }
}

// ================= معالجة الصور ================= 
function handleImageSelection(input) {
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) {
            selectedBase64Image = e.target.result;
            document.getElementById('imagePreview').src = selectedBase64Image;
            document.getElementById('imagePreviewContainer').classList.remove('hidden');
            document.getElementById('clearImageBtn').classList.remove('hidden');
            document.getElementById('imageUploadBtnText').innerText = "تم إدراج الصورة";
        }
        reader.readAsDataURL(input.files[0]);
    }
}

function clearSelectedImage() {
    selectedBase64Image = null;
    document.getElementById('postImageFileInput').value = '';
    document.getElementById('imagePreviewContainer').classList.add('hidden');
    document.getElementById('clearImageBtn').classList.add('hidden');
    document.getElementById('imageUploadBtnText').innerText = "اختر صورة لتضمينها";
}

// ================= نشر منشور جديد ================= 
function publishNewPost() {
    // In a real application, this would upload the image to Firebase Storage
    // and save post data to Firestore/Realtime Database.

    const content = document.getElementById('newPostContent').value.trim();
    const tagsInput = document.getElementById('newPostTags').value.trim();

    if (!content) {
        showToast("يرجى كتابة محتوى المنشور!");
        return;
    }

    let formattedTags = [];
    if (tagsInput) {
        formattedTags = tagsInput.split(' ')
            .map(t => t.trim())
            .filter(t => t.length > 0)
            .map(t => t.startsWith('#') ? t : '#' + t);
    }

    const newPost = {
        id: "p_" + Date.now(),
        userId: "currentUser",
        content: content,
        tags: formattedTags,
        image: selectedBase64Image,
        likes: 0,
        liked: false,
        createdAt: "الآن",
        comments: []
    };

    posts.unshift(newPost);
    saveDataToStorage();

    document.getElementById('newPostContent').value = '';
    document.getElementById('newPostTags').value = '';
    clearSelectedImage();

    showToast("تم النشر على Flow-Afnan بنجاح!");
    showView('feed');
}

// ================= نظام التعليقات التفاعلي (مع إصلاح مشكلة روابط الملفات الشخصية) ================= 
function toggleCommentsModal(isOpen) {
    const modal = document.getElementById('commentsModal');
    const innerDiv = modal.querySelector('div');

    if (isOpen) {
        modal.classList.remove('pointer-events-none');
        modal.classList.add('opacity-100');
        innerDiv.classList.remove('translate-y-full');
        innerDiv.classList.add('translate-y-0');
    } else {
        modal.classList.add('pointer-events-none');
        modal.classList.remove('opacity-100');
        innerDiv.classList.remove('translate-y-0');
        innerDiv.classList.add('translate-y-full');
        activeCommentsPostId = null;
    }
}

function openCommentsModal(postId) {
    activeCommentsPostId = postId;
    const post = posts.find(p => p.id === postId);
    if (!post) return;

    const commentCount = post.comments ? post.comments.length : 0;
    document.getElementById('modalCommentsCount').innerText = commentCount;

    renderCommentsList(post);
    toggleCommentsModal(true);
    lucide.createIcons();
}

function renderCommentsList(post) {
    const listContainer = document.getElementById('modalCommentsList');
    listContainer.innerHTML = '';

    if (!post.comments || post.comments.length === 0) {
        listContainer.innerHTML = `
            <div class="text-center py-10 text-neutral-400">
                <i data-lucide="message-square" class="w-8 h-8 mx-auto stroke-[1.2] mb-1.5 text-neutral-300"></i>
                <p class="text-[11px]">كن أول من يكتب تعليقاً على هذا المنشور!</p>
            </div>
        `;
        return;
    }

    post.comments.forEach(comment => {
        // ✅ إصلاح المشكلة: البحث الفعلي عن معرّف المستخدم أو استخدام currentUser كقيمة افتراضية
        const userId = comment.userId || "currentUser"; 
        
        // ✅ التحقق من أن المستخدم موجود في قاعدة البيانات
        const commentUser = users[userId];
        const userName = commentUser ? commentUser.name : comment.name;
        const userAvatar = commentUser ? commentUser.avatar : comment.avatar;
        
        const commentHTML = `
            <div class="flex items-start gap-2.5 pb-3 border-b border-neutral-50/50">
                <!-- ✅ جعل الصورة قابلة للنقر لفتح بروفايل كاتب التعليق فوراً -->
                <img src="${userAvatar}" alt="${userName}" class="w-8 h-8 rounded-full object-cover border border-neutral-100 flex-shrink-0 cursor-pointer hover:scale-105 transition-transform comment-user-avatar" onclick="showProfileView('${userId}')">
                <div class="bg-neutral-50/80 p-2.5 rounded-2xl rounded-tr-none flex-1">
                    <span class="font-black text-[11px] block text-neutral-900 mb-0.5 cursor-pointer hover:underline" onclick="showProfileView('${userId}')">${userName}</span>
                    <p class="text-neutral-700 leading-relaxed text-xs">${comment.text}</p>
                </div>
            </div>
        `;
        listContainer.insertAdjacentHTML('beforeend', commentHTML);
    });
}

function submitNewComment() {
    const input = document.getElementById('newCommentInput');
    const text = input.value.trim();
    if (!text) return;

    const post = posts.find(p => p.id === activeCommentsPostId);
    if (!post) return;

    if (!post.comments) post.comments = [];

    // حفظ التعليق الجديد وربطه بمعرّف المستخدم الحالي 'currentUser'
    post.comments.push({
        userId: "currentUser",
        name: users.currentUser.name,
        avatar: users.currentUser.avatar,
        text: text
    });

    saveDataToStorage();
    input.value = '';

    document.getElementById('modalCommentsCount').innerText = post.comments.length;
    renderCommentsList(post);
    
    if (currentActiveView === 'feed') {
        renderFeed();
    } else {
        renderProfilePosts(activeProfileUserId);
    }

    showToast("تمت إضافة تعليقك!");
    
    const listContainer = document.getElementById('modalCommentsList');
    listContainer.scrollTop = listContainer.scrollHeight;
}

// ================= صفحة المحادثة ================= 
function openFullPageChat() {
    const user = users[activeProfileUserId];
    if (!user) return;

    document.getElementById('chatUserAvatar').src = user.avatar;
    document.getElementById('chatUserName').innerText = user.name;

    const chatArea = document.getElementById('chatMessagesArea');
    chatArea.innerHTML = `
        <div class="bg-neutral-200 text-neutral-800 p-3 rounded-2xl rounded-tr-none max-w-[85%] self-start text-xs leading-relaxed shadow-sm">
            مرحباً بك! يمكنك تبادل الأفكار الحرة بأمان. اكتب رسالة في صندوق الرسائل المثبت أدناه وسيرد عليك <strong>${user.name}</strong> مباشرة لمتابعة الدردشة والتجربة.
        </div>
    `;

    showView('chat');
}

function exitChatView() {
    showProfileView(activeProfileUserId);
}

function sendChatMessage() {
    // In a real application, this would send messages to Realtime Database.

    const input = document.getElementById('chatInputMessage');
    const text = input.value.trim();
    if (!text) return;

    const chatArea = document.getElementById('chatMessagesArea');

    const myMsgHTML = `
        <div class="bg-neutral-900 text-white p-3 rounded-2xl rounded-tl-none max-w-[85%] self-end text-xs leading-relaxed shadow-md mb-2">
            ${text}
        </div>
    `;
    chatArea.insertAdjacentHTML('beforeend', myMsgHTML);
    input.value = '';
    chatArea.scrollTop = chatArea.scrollHeight;

    setTimeout(() => {
        const responses = [
            "أهلاً بك! لقد قرأت رسالتك، سأقوم بالتواصل الحقيقي فور تفرغي على التطبيق.",
            "يسعدني تواجدك، وسأتابع معك المحادثة قريباً.",
            "شكراً لرسالتك المميزة! يسعدني تبادل الآراء معكم دائماً."
        ];
        const randResponse = responses[Math.floor(Math.random() * responses.length)];

        const responseHTML = `
            <div class="bg-neutral-200 text-neutral-800 p-3 rounded-2xl rounded-tr-none max-w-[85%] self-start text-xs leading-relaxed shadow-sm mb-2">
                ${randResponse}
            </div>
        `;
        chatArea.insertAdjacentHTML('beforeend', responseHTML);
        chatArea.scrollTop = chatArea.scrollHeight;
    }, 1000);
}

function handleChatEnter(e) {
    if (e.key === 'Enter') {
        sendChatMessage();
    }
}

// ================= تعديل الملف الشخصي ================= 
function toggleEditProfileModal(isOpen) {
    const modal = document.getElementById('editProfileModal');
    const innerDiv = modal.querySelector('div');

    if (isOpen) {
        modal.classList.remove('pointer-events-none');
        modal.classList.add('opacity-100');
        innerDiv.classList.remove('translate-y-full');
        innerDiv.classList.add('translate-y-0');
    } else {
        modal.classList.add('pointer-events-none');
        modal.classList.remove('opacity-100');
        innerDiv.classList.remove('translate-y-0');
        innerDiv.classList.add('translate-y-full');
    }
}

function openEditProfileModal() {
    const user = users.currentUser;
    document.getElementById('editProfileNameInput').value = user.name;
    document.getElementById('editProfileBioInput').value = user.bio || "";
    document.getElementById('editProfileAvatarPreview').src = user.avatar;

    selectedBase64Avatar = null;

    const timePassed = Date.now() - user.lastAvatarUpdate;
    const sevenDaysInMs = 7 * 24 * 60 * 60 * 1000;

    const warningEl = document.getElementById('avatarTimeRestrictionWarning');
    const uploadLabel = document.getElementById('avatarUploadLabel');
    const devTools = document.getElementById('devToolsContainer');

    if (timePassed < sevenDaysInMs && user.lastAvatarUpdate !== 0) {
        warningEl.classList.remove('hidden');
        uploadLabel.classList.add('opacity-50', 'pointer-events-none');
        devTools.classList.remove('hidden');
    } else {
        warningEl.classList.add('hidden');
        uploadLabel.classList.remove('opacity-50', 'pointer-events-none');
        devTools.classList.add('hidden');
    }

    toggleEditProfileModal(true);
    lucide.createIcons();
}

function handleAvatarSelection(input) {
    const timePassed = Date.now() - users.currentUser.lastAvatarUpdate;
    const sevenDaysInMs = 7 * 24 * 60 * 60 * 1000;

    if (timePassed < sevenDaysInMs && users.currentUser.lastAvatarUpdate !== 0) {
        showToast("⚠️ يمكنك تغيير الصورة مرة واحدة فقط كل 7 أيام!");
        return;
    }

    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) {
            selectedBase64Avatar = e.target.result;
            document.getElementById('editProfileAvatarPreview').src = selectedBase64Avatar;
        }
        reader.readAsDataURL(input.files[0]);
    }
}

function saveProfileChanges() {
    // In a real application, this would upload the avatar to Firebase Storage
    // and update user data in Firestore/Realtime Database.

    const newName = document.getElementById('editProfileNameInput').value.trim();
    const newBio = document.getElementById('editProfileBioInput').value.trim();

    if (!newName) {
        showToast("يرجى إدخال اسم المستخدم!");
        return;
    }

    users.currentUser.name = newName;
    users.currentUser.bio = newBio;

    if (selectedBase64Avatar) {
        users.currentUser.avatar = selectedBase64Avatar;
        users.currentUser.lastAvatarUpdate = Date.now();
    }

    saveDataToStorage();
    toggleEditProfileModal(false);
    showToast("تم حفظ التغييرات بنجاح!");
    showProfileView("currentUser");
}

function resetAvatarTimer() {
    users.currentUser.lastAvatarUpdate = 0;
    saveDataToStorage();
    showToast("✅ تم إعادة تعيين مؤقت الصورة!");
    openEditProfileModal();
}

// ================= إجراءات إضافية ================= 
function reportUserAction() {
    showToast("تم إرسال التقرير إلى فريق الدعم. شكراً لك!");
}

function requestVerification() {
    // Open face verification modal
    openFaceVerificationModal();
}

function viewFullImage(imageUrl) {
    // In a real application, this might fetch the full image from Google Drive/Firebase Storage.

    showToast("عرض الصورة بحجم كامل (في تطبيق حقيقي)");
}

// تصدير الدوال إلى نافذة المتصفح لتكون متاحة في HTML
window.simulateLogin = simulateLogin;
window.showView = showView;
window.toggleSearchBar = toggleSearchBar;
window.filterPosts = filterPosts;
window.showProfileView = showProfileView;
window.showMyProfile = showMyProfile;
window.toggleLike = toggleLike;
window.handleImageSelection = handleImageSelection;
window.clearSelectedImage = clearSelectedImage;
window.publishNewPost = publishNewPost;
window.toggleCommentsModal = toggleCommentsModal;
window.openCommentsModal = openCommentsModal;
window.submitNewComment = submitNewComment;
window.openFullPageChat = openFullPageChat;
window.exitChatView = exitChatView;
window.sendChatMessage = sendChatMessage;
window.handleChatEnter = handleChatEnter;
window.toggleEditProfileModal = toggleEditProfileModal;
window.openEditProfileModal = openEditProfileModal;
window.handleAvatarSelection = handleAvatarSelection;
window.saveProfileChanges = saveProfileChanges;
window.resetAvatarTimer = resetAvatarTimer;
window.reportUserAction = reportUserAction;
window.requestVerification = requestVerification;
window.viewFullImage = viewFullImage;
window.openFaceVerificationModal = openFaceVerificationModal;
window.closeFaceVerificationModal = closeFaceVerificationModal;
window.submitFaceVerification = submitFaceVerification;
window.logout = logout;

// ================= تهيئة التطبيق ================= 
document.addEventListener('DOMContentLoaded', function() {
    lucide.createIcons();
    // التحقق من حالة التوثيق عند التحميل
    if (users.currentUser) {
        document.getElementById('loginView').classList.add('hidden');
        document.getElementById('mainHeader').classList.remove('hidden');
        document.getElementById('mainContentArea').classList.remove('hidden');
        showView('feed');
    }
});


// ================= نظام التحقق بالوجه عبر الكاميرا ================= 
let capturedFaces = [];
let faceVerificationStream = null;

function openFaceVerificationModal() {
    const modal = document.getElementById('faceVerificationModal');
    const innerDiv = modal.querySelector('div');
    
    modal.classList.remove('pointer-events-none');
    modal.classList.add('opacity-100');
    innerDiv.classList.remove('translate-y-full');
    innerDiv.classList.add('translate-y-0');
    
    capturedFaces = [];
    startFaceVerificationCamera();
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
                // Capture face image
                const canvas = document.createElement('canvas');
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(video, 0, 0);
                
                const faceImage = canvas.toDataURL('image/jpeg');
                capturedFaces.push(faceImage);
                
                // Update UI
                updateFaceVerificationUI();
                
                // Wait before capturing next face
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

function submitFaceVerification() {
    if (capturedFaces.length < 2) {
        showToast('يرجى التقاط صورتين من وجهك!');
        return;
    }
    
    // Store verification request in localStorage (in real app, send to Firebase)
    const verificationRequest = {
        userId: users.currentUser.id,
        faces: capturedFaces,
        timestamp: new Date().toISOString(),
        status: 'pending'
    };
    
    let verificationRequests = JSON.parse(localStorage.getItem('verification_requests')) || [];
    verificationRequests.push(verificationRequest);
    localStorage.setItem('verification_requests', JSON.stringify(verificationRequests));
    
    showToast('✅ تم إرسال طلب التحقق! سيتم مراجعته قريباً.');
    closeFaceVerificationModal();
}

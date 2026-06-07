// ================= بيانات المستخدمين والمنشورات (بيانات تجريبية ثابتة) =================
const defaultUsers = {
    "user1": {
        id: "user1",
        name: "أحمد العتيبي",
        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
        bio: "مصمم واجهات المستخدم والتجارب الرقمية. أؤمن بأن البساطة هي الفخامة الحقيقية.",
        isVerified: true,
        hasGoldBadge: false,
        isOnline: true
    },
    "user2": {
        id: "user2",
        name: "سارة المهدي",
        avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
        bio: "مهندسة برمجيات ومهتمة بالذكاء الاصطناعي والفلسفة الوجودية.",
        isVerified: true,
        hasGoldBadge: true,
        isOnline: false
    },
    "user3": {
        id: "user3",
        name: "خالد بن الوليد",
        avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
        bio: "باحث وكاتب في التاريخ القديم. أسعى لتبسيط العلوم والمعارف.",
        isVerified: false,
        hasGoldBadge: false,
        isOnline: true
    },
    "currentUser": {
        id: "currentUser",
        name: "المستخدم الجديد",
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
        bio: "مرحباً بك على Flow-Afnan! يمكنك تعديل ملفك الشخصي.",
        isVerified: false,
        hasGoldBadge: false,
        isOnline: true
    }
};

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
            { userId: "user3", name: "خالد بن الوليد", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150", text: "فلسفة رائعة جداً في التصميم." }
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

// ================= متغيرات الحالة =================
let users = { ...defaultUsers };
let posts = [...defaultPosts];
let selectedBase64Image = null;
let selectedBase64Avatar = null;
let activeProfileUserId = null;
let currentActiveView = "feed";
let searchQuery = "";
let activeCommentsPostId = null;

// ================= عرض الواجهات =================
function showView(viewName) {
    const views = ['feed', 'explore', 'notifications', 'profile', 'publish', 'chat'];
    views.forEach(v => {
        const el = document.getElementById(v + 'View');
        if (el) el.classList.add('hidden');
    });

    const targetView = document.getElementById(viewName + 'View');
    if (targetView) targetView.classList.remove('hidden');
    
    currentActiveView = viewName;
    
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

// ================= عرض الملف الشخصي =================
function showProfileView(userId) {
    activeProfileUserId = userId;
    const user = users[userId];
    if (!user) return;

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

// ================= عرض المنشورات =================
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

    document.getElementById('newPostContent').value = '';
    document.getElementById('newPostTags').value = '';
    clearSelectedImage();

    showToast("تم النشر على Flow-Afnan بنجاح!");
    showView('feed');
}

// ================= نظام التعليقات =================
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
        const commentUser = users[comment.userId] || { name: comment.name, avatar: comment.avatar };
        listContainer.insertAdjacentHTML('beforeend', `
            <div class="flex gap-3 py-3 border-b border-neutral-50 last:border-b-0">
                <img src="${commentUser.avatar}" alt="${commentUser.name}" class="w-9 h-9 rounded-full object-cover cursor-pointer" onclick="showProfileView('${comment.userId}')">
                <div class="flex-1">
                    <div class="flex items-center gap-1.5">
                        <span class="font-bold text-xs text-neutral-900 cursor-pointer hover:underline" onclick="showProfileView('${comment.userId}')">${commentUser.name}</span>
                        <span class="text-[9px] text-neutral-400">منذ قليل</span>
                    </div>
                    <p class="text-xs text-neutral-700 mt-1">${comment.text}</p>
                </div>
            </div>
        `);
    });
}

function submitNewComment() {
    const commentInput = document.getElementById('commentInput');
    const commentText = commentInput.value.trim();

    if (!commentText) {
        showToast("الرجاء كتابة تعليق");
        return;
    }

    const post = posts.find(p => p.id === activeCommentsPostId);
    if (!post) return;

    const newComment = {
        userId: "currentUser",
        name: users.currentUser.name,
        avatar: users.currentUser.avatar,
        text: commentText
    };

    if (!post.comments) post.comments = [];
    post.comments.push(newComment);

    commentInput.value = '';
    renderCommentsList(post);
    document.getElementById('modalCommentsCount').innerText = post.comments.length;
    showToast("تم إضافة التعليق!");
}

// ================= الرسائل الخاصة =================
function openFullPageChat(userId) {
    activeProfileUserId = userId;
    const user = users[userId];
    if (!user) return;

    showView('chat');
    document.getElementById('chatUserName').innerText = user.name;
    document.getElementById('chatUserAvatar').src = user.avatar;

    renderChatMessages();
    lucide.createIcons();
}

function exitChatView() {
    activeProfileUserId = null;
    showView('feed');
}

function sendChatMessage() {
    const messageInput = document.getElementById('chatMessageInput');
    const messageText = messageInput.value.trim();

    if (!messageText) return;

    const messagesContainer = document.getElementById('chatMessagesContainer');
    messagesContainer.insertAdjacentHTML('beforeend', `
        <div class="flex justify-end mb-3">
            <div class="bg-neutral-900 text-white rounded-2xl px-4 py-2.5 max-w-xs text-xs leading-relaxed">
                ${messageText}
            </div>
        </div>
    `);

    messageInput.value = '';
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    showToast("تم إرسال الرسالة!");
}

function handleChatEnter(event) {
    if (event.key === 'Enter') {
        sendChatMessage();
    }
}

function renderChatMessages() {
    const container = document.getElementById('chatMessagesContainer');
    container.innerHTML = `
        <div class="flex justify-start mb-3">
            <div class="bg-neutral-100 text-neutral-900 rounded-2xl px-4 py-2.5 max-w-xs text-xs leading-relaxed">
                مرحباً! كيف حالك؟
            </div>
        </div>
    `;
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
    document.getElementById('editProfileBioInput').value = user.bio;
    toggleEditProfileModal(true);
}

function handleAvatarSelection(input) {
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
    const name = document.getElementById('editProfileNameInput').value.trim();
    const bio = document.getElementById('editProfileBioInput').value.trim();

    if (!name) {
        showToast("الاسم مطلوب");
        return;
    }

    users.currentUser.name = name;
    users.currentUser.bio = bio;

    if (selectedBase64Avatar) {
        users.currentUser.avatar = selectedBase64Avatar;
        selectedBase64Avatar = null;
    }

    showToast("تم تحديث الملف الشخصي بنجاح!");
    toggleEditProfileModal(false);
    showProfileView("currentUser");
}

function resetAvatarTimer() {
    showToast("تم إعادة تعيين مؤقت الصورة");
}

// ================= وظائف إضافية =================
function reportUserAction() {
    showToast("تم إرسال التقرير إلى فريق الدعم. شكراً لك!");
}

function requestVerification() {
    showToast("تم إرسال طلب التحقق! سيتم مراجعته قريباً.");
}

function viewFullImage(imageUrl) {
    showToast("عرض الصورة بحجم كامل (في تطبيق حقيقي)");
}

function openFaceVerificationModal() {
    const modal = document.getElementById('faceVerificationModal');
    const innerDiv = modal.querySelector('div');
    
    modal.classList.remove('pointer-events-none');
    modal.classList.add('opacity-100');
    innerDiv.classList.remove('translate-y-full');
    innerDiv.classList.add('translate-y-0');
}

function closeFaceVerificationModal() {
    const modal = document.getElementById('faceVerificationModal');
    const innerDiv = modal.querySelector('div');
    
    modal.classList.add('pointer-events-none');
    modal.classList.remove('opacity-100');
    innerDiv.classList.remove('translate-y-0');
    innerDiv.classList.add('translate-y-full');
}

function submitFaceVerification() {
    showToast("تم إرسال طلب التحقق بالوجه!");
    closeFaceVerificationModal();
}

// ================= تهيئة التطبيق =================
document.addEventListener('DOMContentLoaded', function() {
    lucide.createIcons();
    showView('feed');
});

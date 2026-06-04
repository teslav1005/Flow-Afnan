import { db, storage, rtdb, auth } from './firebase-config.js';
import { 
    collection, 
    addDoc, 
    getDocs, 
    query, 
    where, 
    orderBy, 
    updateDoc, 
    deleteDoc, 
    doc, 
    getDoc,
    setDoc,
    increment,
    arrayUnion,
    arrayRemove,
    onSnapshot,
    Timestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { 
    ref, 
    uploadBytes, 
    getDownloadURL,
    deleteObject
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";
import {
    ref as rtdbRef,
    set,
    get,
    onValue,
    push,
    remove,
    update
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";

// ================= إدارة بيانات المستخدمين =================
export async function createUserProfile(userId, userData) {
    try {
        await setDoc(doc(db, "users", userId), {
            ...userData,
            createdAt: Timestamp.now(),
            isVerified: false,
            hasGoldBadge: false,
            isOnline: true,
            lastActive: Timestamp.now()
        });
        return true;
    } catch (error) {
        console.error("Error creating user profile:", error);
        throw error;
    }
}

export async function getUserProfile(userId) {
    try {
        const docSnap = await getDoc(doc(db, "users", userId));
        if (docSnap.exists()) {
            return { id: docSnap.id, ...docSnap.data() };
        }
        return null;
    } catch (error) {
        console.error("Error getting user profile:", error);
        throw error;
    }
}

export async function updateUserProfile(userId, updates) {
    try {
        await updateDoc(doc(db, "users", userId), {
            ...updates,
            lastActive: Timestamp.now()
        });
        return true;
    } catch (error) {
        console.error("Error updating user profile:", error);
        throw error;
    }
}

// ================= إدارة المنشورات =================
export async function createPost(userId, postData, imageFile = null) {
    try {
        let imageUrl = null;
        
        // رفع الصورة إذا كانت موجودة
        if (imageFile) {
            imageUrl = await uploadPostImage(userId, imageFile);
        }
        
        const newPost = {
            userId: userId,
            content: postData.content,
            imageUrl: imageUrl,
            likes: [],
            likesCount: 0,
            commentsCount: 0,
            createdAt: Timestamp.now(),
            updatedAt: Timestamp.now()
        };
        
        const docRef = await addDoc(collection(db, "posts"), newPost);
        return { id: docRef.id, ...newPost };
    } catch (error) {
        console.error("Error creating post:", error);
        throw error;
    }
}

export async function getPosts(limit = 20) {
    try {
        const q = query(
            collection(db, "posts"),
            orderBy("createdAt", "desc")
        );
        
        const querySnapshot = await getDocs(q);
        const posts = [];
        
        for (const doc of querySnapshot.docs) {
            const postData = doc.data();
            const userData = await getUserProfile(postData.userId);
            posts.push({
                id: doc.id,
                ...postData,
                user: userData
            });
        }
        
        return posts;
    } catch (error) {
        console.error("Error getting posts:", error);
        throw error;
    }
}

export async function getUserPosts(userId) {
    try {
        const q = query(
            collection(db, "posts"),
            where("userId", "==", userId),
            orderBy("createdAt", "desc")
        );
        
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    } catch (error) {
        console.error("Error getting user posts:", error);
        throw error;
    }
}

export async function deletePost(postId) {
    try {
        await deleteDoc(doc(db, "posts", postId));
        return true;
    } catch (error) {
        console.error("Error deleting post:", error);
        throw error;
    }
}

export async function likePost(postId, userId) {
    try {
        const postRef = doc(db, "posts", postId);
        const postSnap = await getDoc(postRef);
        
        if (postSnap.exists()) {
            const likes = postSnap.data().likes || [];
            
            if (!likes.includes(userId)) {
                await updateDoc(postRef, {
                    likes: arrayUnion(userId),
                    likesCount: increment(1)
                });
                return true;
            }
        }
        return false;
    } catch (error) {
        console.error("Error liking post:", error);
        throw error;
    }
}

export async function unlikePost(postId, userId) {
    try {
        const postRef = doc(db, "posts", postId);
        await updateDoc(postRef, {
            likes: arrayRemove(userId),
            likesCount: increment(-1)
        });
        return true;
    } catch (error) {
        console.error("Error unliking post:", error);
        throw error;
    }
}

// ================= إدارة التعليقات =================
export async function addComment(postId, userId, commentText) {
    try {
        const comment = {
            userId: userId,
            text: commentText,
            createdAt: Timestamp.now(),
            likes: [],
            likesCount: 0
        };
        
        const docRef = await addDoc(
            collection(db, "posts", postId, "comments"),
            comment
        );
        
        // تحديث عدد التعليقات في المنشور
        await updateDoc(doc(db, "posts", postId), {
            commentsCount: increment(1)
        });
        
        return { id: docRef.id, ...comment };
    } catch (error) {
        console.error("Error adding comment:", error);
        throw error;
    }
}

export async function getComments(postId) {
    try {
        const q = query(
            collection(db, "posts", postId, "comments"),
            orderBy("createdAt", "desc")
        );
        
        const querySnapshot = await getDocs(q);
        const comments = [];
        
        for (const doc of querySnapshot.docs) {
            const commentData = doc.data();
            const userData = await getUserProfile(commentData.userId);
            comments.push({
                id: doc.id,
                ...commentData,
                user: userData
            });
        }
        
        return comments;
    } catch (error) {
        console.error("Error getting comments:", error);
        throw error;
    }
}

export async function deleteComment(postId, commentId) {
    try {
        await deleteDoc(doc(db, "posts", postId, "comments", commentId));
        
        // تحديث عدد التعليقات
        await updateDoc(doc(db, "posts", postId), {
            commentsCount: increment(-1)
        });
        
        return true;
    } catch (error) {
        console.error("Error deleting comment:", error);
        throw error;
    }
}

// ================= إدارة الرسائل الفورية =================
export async function sendMessage(senderId, receiverId, messageText) {
    try {
        const chatId = [senderId, receiverId].sort().join('_');
        const messageRef = push(rtdbRef(rtdb, `chats/${chatId}/messages`));
        
        await set(messageRef, {
            senderId: senderId,
            receiverId: receiverId,
            text: messageText,
            timestamp: Date.now(),
            read: false
        });
        
        // تحديث آخر رسالة في المحادثة
        await update(rtdbRef(rtdb, `chats/${chatId}`), {
            lastMessage: messageText,
            lastMessageTime: Date.now(),
            lastMessageSender: senderId
        });
        
        return true;
    } catch (error) {
        console.error("Error sending message:", error);
        throw error;
    }
}

export async function getMessages(senderId, receiverId, callback) {
    try {
        const chatId = [senderId, receiverId].sort().join('_');
        const messagesRef = rtdbRef(rtdb, `chats/${chatId}/messages`);
        
        onValue(messagesRef, (snapshot) => {
            const messages = [];
            snapshot.forEach((childSnapshot) => {
                messages.push({
                    id: childSnapshot.key,
                    ...childSnapshot.val()
                });
            });
            callback(messages.sort((a, b) => a.timestamp - b.timestamp));
        });
    } catch (error) {
        console.error("Error getting messages:", error);
        throw error;
    }
}

export async function getConversations(userId, callback) {
    try {
        const chatsRef = rtdbRef(rtdb, 'chats');
        
        onValue(chatsRef, (snapshot) => {
            const conversations = [];
            snapshot.forEach((childSnapshot) => {
                const chatId = childSnapshot.key;
                if (chatId.includes(userId)) {
                    const chatData = childSnapshot.val();
                    conversations.push({
                        id: chatId,
                        ...chatData
                    });
                }
            });
            callback(conversations);
        });
    } catch (error) {
        console.error("Error getting conversations:", error);
        throw error;
    }
}

// ================= إدارة طلبات التحقق =================
export async function submitVerificationRequest(userId, faceImages) {
    try {
        const verification = {
            userId: userId,
            faces: faceImages,
            status: 'pending',
            createdAt: Timestamp.now(),
            reviewedAt: null,
            reviewedBy: null
        };
        
        const docRef = await addDoc(collection(db, "verifications"), verification);
        return { id: docRef.id, ...verification };
    } catch (error) {
        console.error("Error submitting verification:", error);
        throw error;
    }
}

export async function getVerificationRequests() {
    try {
        const q = query(
            collection(db, "verifications"),
            where("status", "==", "pending"),
            orderBy("createdAt", "desc")
        );
        
        const querySnapshot = await getDocs(q);
        const requests = [];
        
        for (const doc of querySnapshot.docs) {
            const verData = doc.data();
            const userData = await getUserProfile(verData.userId);
            requests.push({
                id: doc.id,
                ...verData,
                user: userData
            });
        }
        
        return requests;
    } catch (error) {
        console.error("Error getting verification requests:", error);
        throw error;
    }
}

export async function approveVerification(verificationId, adminId) {
    try {
        const verRef = doc(db, "verifications", verificationId);
        const verSnap = await getDoc(verRef);
        
        if (verSnap.exists()) {
            const userId = verSnap.data().userId;
            
            // تحديث طلب التحقق
            await updateDoc(verRef, {
                status: 'approved',
                reviewedAt: Timestamp.now(),
                reviewedBy: adminId
            });
            
            // تحديث بيانات المستخدم
            await updateUserProfile(userId, { isVerified: true });
            
            return true;
        }
        return false;
    } catch (error) {
        console.error("Error approving verification:", error);
        throw error;
    }
}

export async function rejectVerification(verificationId, adminId) {
    try {
        const verRef = doc(db, "verifications", verificationId);
        
        await updateDoc(verRef, {
            status: 'rejected',
            reviewedAt: Timestamp.now(),
            reviewedBy: adminId
        });
        
        return true;
    } catch (error) {
        console.error("Error rejecting verification:", error);
        throw error;
    }
}

export async function grantGoldBadge(userId) {
    try {
        await updateUserProfile(userId, { hasGoldBadge: true });
        return true;
    } catch (error) {
        console.error("Error granting gold badge:", error);
        throw error;
    }
}

export async function removeGoldBadge(userId) {
    try {
        await updateUserProfile(userId, { hasGoldBadge: false });
        return true;
    } catch (error) {
        console.error("Error removing gold badge:", error);
        throw error;
    }
}

// ================= رفع الملفات =================
export async function uploadPostImage(userId, imageFile) {
    try {
        const fileName = `posts/${userId}/${Date.now()}_${imageFile.name}`;
        const fileRef = ref(storage, fileName);
        
        await uploadBytes(fileRef, imageFile);
        const downloadUrl = await getDownloadURL(fileRef);
        
        return downloadUrl;
    } catch (error) {
        console.error("Error uploading post image:", error);
        throw error;
    }
}

export async function uploadProfileImage(userId, imageFile) {
    try {
        const fileName = `profiles/${userId}/avatar_${Date.now()}`;
        const fileRef = ref(storage, fileName);
        
        await uploadBytes(fileRef, imageFile);
        const downloadUrl = await getDownloadURL(fileRef);
        
        // تحديث صورة البروفايل
        await updateUserProfile(userId, { avatar: downloadUrl });
        
        return downloadUrl;
    } catch (error) {
        console.error("Error uploading profile image:", error);
        throw error;
    }
}

export async function uploadVerificationImages(userId, imageFiles) {
    try {
        const uploadedUrls = [];
        
        for (let i = 0; i < imageFiles.length; i++) {
            const fileName = `verifications/${userId}/${Date.now()}_${i}`;
            const fileRef = ref(storage, fileName);
            
            await uploadBytes(fileRef, imageFiles[i]);
            const downloadUrl = await getDownloadURL(fileRef);
            uploadedUrls.push(downloadUrl);
        }
        
        return uploadedUrls;
    } catch (error) {
        console.error("Error uploading verification images:", error);
        throw error;
    }
}

// ================= مراقبة البيانات في الوقت الفعلي =================
export async function watchUserProfile(userId, callback) {
    try {
        const userRef = doc(db, "users", userId);
        
        onSnapshot(userRef, (doc) => {
            if (doc.exists()) {
                callback({ id: doc.id, ...doc.data() });
            }
        });
    } catch (error) {
        console.error("Error watching user profile:", error);
        throw error;
    }
}

export async function watchPosts(callback) {
    try {
        const q = query(
            collection(db, "posts"),
            orderBy("createdAt", "desc")
        );
        
        onSnapshot(q, (querySnapshot) => {
            const posts = [];
            querySnapshot.forEach((doc) => {
                posts.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            callback(posts);
        });
    } catch (error) {
        console.error("Error watching posts:", error);
        throw error;
    }
}

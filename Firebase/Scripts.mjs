import { auth, db, firebaseConfig } from './ClientApp.mjs';
import { getStorage, ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { collection, doc, setDoc, getDoc, getDocs, deleteDoc, query, where } from 'firebase/firestore';
import { getApp } from "firebase/app";

const storage = getStorage(getApp());
const firestore = db;

export const uploadFileToStorage = (file, folderPath, onProgress) => {
  return new Promise((resolve, reject) => {
    const fileName = `${Date.now()}_${file.name}`;
    const storageRef = ref(storage, `${folderPath}/` + fileName);
    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        const progress = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
        if (onProgress) onProgress(progress);
      },
      (error) => {
        console.error('Error uploading file:', error);
        reject(error);
      },
      async () => {
        const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
        resolve({ downloadURL, fileName });
      }
    );
  });
};

export const saveFileMetadata = async (metadata) => {
  const fileId = doc(collection(firestore, 'files')).id;
  await setDoc(doc(firestore, 'files', fileId), {
    ...metadata,
    id: fileId,
    createdAt: new Date().toISOString()
  });
  return fileId;
};

export const fetchAllFiles = async () => {
  const q = collection(firestore, 'files');
  const querySnapshot = await getDocs(q);
  const files = [];
  querySnapshot.forEach((doc) => {
    files.push(doc.data());
  });
  return files;
};

export const deleteFile = async (fileId, fileName, folderPath) => {
  try {
    // Delete from Firestore
    await deleteDoc(doc(firestore, 'files', fileId));
    // Delete from Storage
    const storageRef = ref(storage, `${folderPath}/` + fileName);
    await deleteObject(storageRef);
  } catch (error) {
    console.error("Error deleting file: ", error);
    throw error;
  }
};
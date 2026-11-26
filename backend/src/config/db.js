import mongoose from 'mongoose';
import { config } from './env.js';

let connected = false;

export async function connectDatabase() {
  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(config.mongodbUri, {
      serverSelectionTimeoutMS: 4000,
    });
    connected = true;
    console.log('🗄️  [XERIF-AI MongoDB]: متصل بنجاح بقاعدة الذاكرة العرضية ✅');
  } catch (error) {
    connected = false;
    console.warn(
      `⚠️  [XERIF-AI MongoDB]: تعذر الاتصال (${error.message}). سيعمل النظام بوضع الذاكرة المؤقتة (In-Memory Fallback).`
    );
  }
}

export function isDatabaseConnected() {
  return connected && mongoose.connection.readyState === 1;
}
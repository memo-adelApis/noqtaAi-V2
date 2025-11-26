import mongoose from 'mongoose';

let isConnected = false; // متغير لتتبع حالة الاتصال

export const connectToDB = async () => {
    // تعيين وضع الاستعلام الصارم (للممارسات الجيدة)
    mongoose.set('strictQuery', true);

    if (isConnected) {
        // console.log('MongoDB is already connected');
        return;
    }

    console.log("MONGODB_URI" , process.env.MONGODB_URI)

    // التحقق من وجود رابط الاتصال
    if (!process.env.MONGODB_URI) {
        console.error('FATAL ERROR: MONGODB_URI is not defined in .env.local');
        throw new Error('MONGODB_URI is not defined.');
    }

    try {
        await mongoose.connect(process.env.MONGODB_URI, {
            dbName: 'InvoicesDB',
        });

        isConnected = true;
        // console.log('MongoDB connected successfully');
    } catch (error) {
        console.error('MongoDB connection error:', error);
        throw new Error('Failed to connect to MongoDB.');
    }
};
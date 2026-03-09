import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';

const directoryPath = path.join(process.cwd(), 'public/images');

const MAX_WIDTH = 1920; // Maximum realistic width for standard screens
const QUALITY = 80;

async function processImages() {
    try {
        const files = await fs.readdir(directoryPath);

        for (const file of files) {
            if (!file.match(/\.(png|jpe?g|webp)$/i)) continue;

            const filePath = path.join(directoryPath, file);
            const tempFilePath = path.join(directoryPath, `temp_${file}`);

            try {
                const metadata = await sharp(filePath).metadata();

                let sharpInstance = sharp(filePath);

                // Resize if wider than MAX_WIDTH
                if (metadata.width && metadata.width > MAX_WIDTH) {
                    sharpInstance = sharpInstance.resize({
                        width: MAX_WIDTH,
                        withoutEnlargement: true,
                    });
                }

                // Optimize according to format
                if (file.toLowerCase().endsWith('.png')) {
                    sharpInstance = sharpInstance.png({ quality: QUALITY, compressionLevel: 8 });
                } else if (file.toLowerCase().match(/\.jpe?g$/)) {
                    sharpInstance = sharpInstance.jpeg({ quality: QUALITY, mozjpeg: true });
                } else if (file.toLowerCase().endsWith('.webp')) {
                    sharpInstance = sharpInstance.webp({ quality: QUALITY });
                }

                await sharpInstance.toFile(tempFilePath);

                // Check if the new file is actually smaller
                const oldStat = await fs.stat(filePath);
                const newStat = await fs.stat(tempFilePath);

                if (newStat.size < oldStat.size) {
                    await fs.rename(tempFilePath, filePath);
                    console.log(`\x1b[32mOptimized ${file}: ${(oldStat.size / 1024).toFixed(2)}KB -> ${(newStat.size / 1024).toFixed(2)}KB\x1b[0m`);
                } else {
                    console.log(`\x1b[33mSkipped ${file}: optimization didn't reduce size.\x1b[0m`);
                    await fs.unlink(tempFilePath);
                }

            } catch (err) {
                console.error(`Error processing ${file}:`, err);
                // Clean up temp file if it exists
                try { await fs.unlink(tempFilePath); } catch (e) { }
            }
        }

        console.log("Done processing all images.");

    } catch (err) {
        console.error('Unable to scan directory: ' + err);
    }
}

processImages();

require('dotenv').config();
const fetch = require('node-fetch');
const { BlobServiceClient } = require('@azure/storage-blob');

// Azure Blob Storage uploader
async function uploadImageToBlob(imageUrl, blobName) {
  const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
  if (!connectionString) {
    throw new Error('AZURE_STORAGE_CONNECTION_STRING not set');
  }
  const containerName = 'stadium-images';
  const blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
  const containerClient = blobServiceClient.getContainerClient(containerName);

  // Ensure container exists
  await containerClient.createIfNotExists({ access: 'blob' });

  // Download the image from URL
  const res = await fetch(imageUrl);
  if (!res.ok) throw new Error(`Failed to download image: ${res.status}`);
  const buffer = await res.buffer();
  const contentType = res.headers.get('content-type') || 'image/jpeg';

  // Upload to Blob
  const blockBlobClient = containerClient.getBlockBlobClient(blobName);
  await blockBlobClient.uploadData(buffer, {
    blobHTTPHeaders: { blobContentType: contentType },
    metadata: { downloadedFrom: imageUrl },
  });

  console.log(`Uploaded ${imageUrl} to ${blockBlobClient.url}`);
  return blockBlobClient.url;
}

// Export the function so it can be used by other scripts/modules
module.exports = { uploadImageToBlob };
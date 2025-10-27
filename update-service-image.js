import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';

const envContent = readFileSync('.env', 'utf-8');
const envVars = {};
envContent.split('\n').forEach(line => {
  const [key, ...valueParts] = line.split('=');
  if (key && valueParts.length) {
    envVars[key.trim()] = valueParts.join('=').trim();
  }
});

const supabase = createClient(
  envVars.VITE_SUPABASE_URL,
  envVars.VITE_SUPABASE_ANON_KEY
);

async function updateServiceImage() {
  const imageUrl = 'https://pkjqehndndxsmwsfpvec.supabase.co/storage/v1/object/public/dentimar-files/1761072648319_0_brush-teethchild.jpg';

  // Find the file by URL - using maybeSingle to avoid errors
  const { data: fileData, error: fileError } = await supabase
    .from('files')
    .select('id, filename, is_public, is_active')
    .eq('public_url', imageUrl)
    .maybeSingle();

  if (fileError) {
    console.error('Error finding file:', fileError);
    return;
  }

  if (!fileData) {
    console.log('File not found in database. Looking for files with similar names...');

    // Search for files with brush-teeth in the name
    const { data: similarFiles, error: searchError } = await supabase
      .from('files')
      .select('id, filename, public_url, is_public, is_active')
      .ilike('filename', '%brush%teeth%');

    if (searchError) {
      console.error('Search error:', searchError);
      return;
    }

    console.log('Found similar files:', similarFiles);

    if (similarFiles && similarFiles.length > 0) {
      const file = similarFiles[0];
      console.log('Using file:', file);

      // Make sure file is public and active
      if (!file.is_public || !file.is_active) {
        console.log('Updating file to be public and active...');
        await supabase
          .from('files')
          .update({ is_public: true, is_active: true })
          .eq('id', file.id);
      }

      // Update pediatric-care service card
      const { data, error } = await supabase
        .from('service_card_images')
        .update({ file_id: file.id })
        .eq('service_slug', 'pediatric-care')
        .select();

      if (error) {
        console.error('Error updating service card:', error);
      } else {
        console.log('Successfully updated pediatric-care service card:', data);
      }
    } else {
      console.log('No matching files found. Please upload the image through the admin panel first.');
    }
    return;
  }

  console.log('Found file:', fileData);

  // Make sure file is public and active
  if (!fileData.is_public || !fileData.is_active) {
    console.log('Updating file to be public and active...');
    await supabase
      .from('files')
      .update({ is_public: true, is_active: true })
      .eq('id', fileData.id);
  }

  // Update pediatric-care service card
  const { data, error } = await supabase
    .from('service_card_images')
    .update({ file_id: fileData.id })
    .eq('service_slug', 'pediatric-care')
    .select();

  if (error) {
    console.error('Error updating service card:', error);
  } else {
    console.log('Successfully updated pediatric-care service card:', data);
  }
}

updateServiceImage();

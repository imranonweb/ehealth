import { supabase } from '../lib/supabase';
import { ALLOWED_FILE_TYPES, ALLOWED_FILE_EXTENSIONS, MAX_FILE_SIZE } from '../lib/validators';

export const storageService = {
  /**
   * Upload a file to the medical-records bucket.
   * Path: patients/{patientId}/{category}/{filename}
   */
  async uploadFile(file, patientId, category = 'general') {
    if (!file) throw new Error('No file provided');
    if (!patientId) throw new Error('Patient ID is required for storage upload');

    const ext = (file.name?.split('.').pop() || '').toLowerCase();
    const isTypeAllowed = ALLOWED_FILE_TYPES.includes(file.type);
    const isExtAllowed = ALLOWED_FILE_EXTENSIONS.includes(`.${ext}`);

    if (!isTypeAllowed || !isExtAllowed) {
      throw new Error('File must be a valid PDF, JPG, JPEG, PNG, or WEBP document');
    }
    if (file.size > MAX_FILE_SIZE) {
      throw new Error('File size must be under 10 MB');
    }

    const randomPart = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    const safeName = `${Date.now()}_${randomPart}.${ext}`;
    const path = `patients/${patientId}/${category}/${safeName}`;

    const { data, error } = await supabase.storage
      .from('medical-records')
      .upload(path, file, {
        cacheControl: '3600',
        contentType: file.type || 'application/octet-stream',
        upsert: false,
      });

    if (error) {
      if (error.statusCode === '400' || error.message?.toLowerCase().includes('row-level security') || error.message?.toLowerCase().includes('policy')) {
        throw new Error(
          'Storage Authorization Error: Active patient consent is required before uploading attachments.'
        );
      }
      throw error;
    }

    return { path: data.path, fullPath: data.fullPath };
  },

  /**
   * Get a short-lived signed URL to view/download a file (5 minutes).
   */
  async getSignedUrl(path) {
    if (!path) throw new Error('No path provided');

    const { data, error } = await supabase.storage
      .from('medical-records')
      .createSignedUrl(path, 300);

    if (error) throw error;
    return data.signedUrl;
  },

  /**
   * Delete a file from storage (best-effort rollback).
   */
  async deleteFile(path) {
    if (!path) return;
    const { error } = await supabase.storage
      .from('medical-records')
      .remove([path]);

    if (error) throw error;
  },

  /**
   * Create a document metadata record in the documents table.
   */
  async createDocumentRecord({ patientId, uploadedBy, recordType, recordId, storagePath, fileName, mimeType, fileSize }) {
    const { data, error } = await supabase
      .from('documents')
      .insert([{
        patient_id: patientId,
        uploaded_by: uploadedBy,
        record_type: recordType,
        record_id: recordId,
        storage_path: storagePath,
        file_name: fileName,
        mime_type: mimeType,
        file_size: fileSize,
      }])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Get documents for a patient record.
   */
  async getDocuments(recordId) {
    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('record_id', recordId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },
};

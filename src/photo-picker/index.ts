// @supersuit/components/photo-picker: pick several photos, caption them with one voice field, and send them through
// the app's own send function. Import the styles once (and the voice field's, for the caption):
//   import '@supersuit/components/photo-picker/styles.css'
export {
  PhotoPicker, defaultPhotoPickerWords, readyPhoto, canRead, MAX_PHOTOS, SEND_AT_ONCE, READY_EDGE, READY_QUALITY, READY_MAX_BYTES,
  accepts, isVideo, videoPoster, videoLength, VIDEO_TYPES, POSTER_TIMEOUT_MS, PHOTOS_ONLY,
  type PhotoPickerProps, type PhotoPickerWords, type PhotoToSend, type SendPhoto, type VideoPoster,
} from './photo-picker.js'

/**
 * Decode a wchar_t (UTF-16LE) buffer region to a JS string.
 * AC shared memory uses wchar_t[] for all string fields (2 bytes per char on Windows).
 */
function decodeWChar(buffer, byteOffset, charCount) {
  const slice = buffer.slice(byteOffset, byteOffset + charCount * 2);
  const str = slice.toString('utf16le');
  // Trim trailing null characters
  const nullIdx = str.indexOf('\0');
  return nullIdx === -1 ? str : str.substring(0, nullIdx);
}

module.exports = { decodeWChar };

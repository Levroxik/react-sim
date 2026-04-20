const koffi = require('koffi');

/**
 * Reads Assetto Corsa shared memory maps via kernel32.dll.
 * Uses koffi for FFI (prebuilt binaries, no node-gyp needed).
 */

const kernel32 = koffi.load('kernel32.dll');

const OpenFileMappingA = kernel32.func('void* __stdcall OpenFileMappingA(uint32_t access, bool inherit, const char* name)');
const MapViewOfFile = kernel32.func('void* __stdcall MapViewOfFile(void* hMap, uint32_t access, uint32_t offHigh, uint32_t offLow, uintptr_t bytes)');
const UnmapViewOfFile = kernel32.func('bool __stdcall UnmapViewOfFile(void* lpBase)');
const CloseHandle = kernel32.func('bool __stdcall CloseHandle(void* hObject)');

const FILE_MAP_READ = 0x0004;

class ShmReader {
  constructor(mapName, byteSize) {
    this._mapName = mapName;
    this._byteSize = byteSize;
    this._handle = null;
    this._pointer = null;
  }

  get isOpen() {
    return this._pointer !== null;
  }

  open() {
    const handle = OpenFileMappingA(FILE_MAP_READ, false, this._mapName);
    if (!handle) {
      throw new Error(`Cannot open shared memory "${this._mapName}" — is Assetto Corsa running?`);
    }
    this._handle = handle;

    const ptr = MapViewOfFile(handle, FILE_MAP_READ, 0, 0, this._byteSize);
    if (!ptr) {
      CloseHandle(handle);
      this._handle = null;
      throw new Error(`Cannot map view of "${this._mapName}"`);
    }
    this._pointer = ptr;
  }

  read() {
    if (!this._pointer) {
      throw new Error(`Shared memory "${this._mapName}" is not open`);
    }
    // koffi.decode returns a JS array of uint8 values; convert to Buffer
    const arr = koffi.decode(this._pointer, koffi.array('uint8_t', this._byteSize));
    return Buffer.from(arr);
  }

  close() {
    if (this._pointer) {
      UnmapViewOfFile(this._pointer);
      this._pointer = null;
    }
    if (this._handle) {
      CloseHandle(this._handle);
      this._handle = null;
    }
  }
}

module.exports = { ShmReader };

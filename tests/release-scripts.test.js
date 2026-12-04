// @vitest-environment node
import zlib from 'node:zlib';
import { describe, it, expect } from 'vitest';
import { computeNextVersion } from '../scripts/bump-version.mjs';
import { createZipBuffer } from '../scripts/zip-utils.mjs';

describe('release scripts', () => {
  describe('computeNextVersion', () => {
    it('bumps patch, minor, major, and explicit semver versions', () => {
      expect(computeNextVersion('1.0.0', 'patch')).toBe('1.0.1');
      expect(computeNextVersion('1.2.3', 'minor')).toBe('1.3.0');
      expect(computeNextVersion('1.2.3', 'major')).toBe('2.0.0');
      expect(computeNextVersion('1.0.0', '2.3.4')).toBe('2.3.4');
    });

    it('throws on invalid current version or bump argument', () => {
      expect(() => computeNextVersion('1.0.0', 'invalid')).toThrow();
      expect(() => computeNextVersion('abc', 'patch')).toThrow();
    });
  });

  describe('createZipBuffer', () => {
    it('creates a valid PKZIP archive whose entries deflate and inflate cleanly', () => {
      const payload = Buffer.from('{"name":"FocusHub"}\n', 'utf8');
      const zip = createZipBuffer([
        { name: 'manifest.json', data: payload },
        { name: 'sub/hello.txt', data: Buffer.from('hello world', 'utf8') },
      ]);

      // Local file header signature PK\x03\x04
      expect(zip.readUInt32LE(0)).toBe(0x04034b50);
      // End of Central Directory signature PK\x05\x06 at tail
      expect(zip.readUInt32LE(zip.length - 22)).toBe(0x06054b50);

      // Extract first entry ("manifest.json") from local header
      const compressedSize = zip.readUInt32LE(18);
      const nameLen = zip.readUInt16LE(26);
      const extraLen = zip.readUInt16LE(28);
      const dataStart = 30 + nameLen + extraLen;
      const inflated = zlib.inflateRawSync(zip.subarray(dataStart, dataStart + compressedSize));
      expect(inflated.toString('utf8')).toBe(payload.toString('utf8'));
    });
  });
});

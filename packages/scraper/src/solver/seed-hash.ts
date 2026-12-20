import { createHash } from "node:crypto";

export const deriveSha256Bytes = (seedInput: string): Buffer => {
	const hash = createHash("sha256");
	hash.update(seedInput);
	const digest = hash.digest();
	return digest;
};

export const hashToRangeInt = (
	seedInput: string,
	minValue: number,
	spanSize: number,
): number => {
	const digestBytes = deriveSha256Bytes(seedInput);
	const unsignedValue = digestBytes.readUInt32BE(0);
	const offset = unsignedValue % spanSize;
	const result = minValue + offset;
	return result;
};

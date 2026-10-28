import bcrypt from 'bcryptjs';

const ROUNDS = 12;

export const hashPassword = (plain) => bcrypt.hash(plain, ROUNDS);

/** Compared against when an email has no account, so both paths take as long. */
export const DUMMY_HASH = bcrypt.hashSync('no-such-account', ROUNDS);
export const verifyPassword = (plain, hash) => bcrypt.compare(plain, hash);

import { PublicKey } from "@solana/web3.js";

const PROGRAM_ID = new PublicKey(
  "3FFk6bGm8NcEV9rth8wsYrfq9fPJoCywoDUhVo552kxc"
);

const IDL = {
  version: "0.1.0",
  name: "notes_dapp",
  instructions: [
    {
      name: "createNotes",
      accounts: [
        { name: "note", isMut: true, isSigner: false },
        { name: "author", isMut: true, isSigner: true },
        { name: "systemProgram", isMut: false, isSigner: false },
      ],
      args: [
        { name: "title", type: "string" },
        { name: "content", type: "string" },
      ],
    },
    {
      name: "updateNotes",
      accounts: [
        { name: "note", isMut: true, isSigner: false },
        { name: "author", isMut: false, isSigner: true },
      ],
      args: [{ name: "content", type: "string" }],
    },
    {
      name: "deleteNotes",
      accounts: [
        { name: "note", isMut: true, isSigner: false },
        { name: "author", isMut: true, isSigner: true },
      ],
      args: [],
    },
  ],
  accounts: [
    {
      name: "Note",
      type: {
        kind: "struct",
        fields: [
          { name: "author", type: "publicKey" },
          { name: "title", type: "string" },
          { name: "content", type: "string" },
          { name: "createdAt", type: "i64" },
          { name: "lastUpdated", type: "i64" },
        ],
      },
    },
  ],
  errors: [
    {
      code: 6000,
      name: "TitleTooLong",
      msg: "Title Cannot be longer than 100 chars",
    },
    {
      code: 6001,
      name: "ContentTooLong",
      msg: "Content Cannot be longer than 1000 chars",
    },
    { code: 6002, name: "TitleEmpty", msg: "Title Cannot be empty" },
    { code: 6003, name: "ContentEmpty", msg: "Conetent Cannot be empty" },
    { code: 6004, name: "Unauthorized", msg: "Unauthorized" },
  ],
};

export default function Home() {
  return <div>Notes App</div>;
}

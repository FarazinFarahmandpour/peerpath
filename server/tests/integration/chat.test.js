const http = require("http");
const request = require("supertest");
const { io: connect } = require("socket.io-client");
const { startDB, stopDB, clearDB, createUser } = require("../setup");
const app = require("../../app");
const Message = require("../../models/Message");
const startChat = require("../../sockets/chat");

const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
let io;
let url;
let negar;
let sina;
let sockets = [];

beforeAll(async () => {
    await startDB();
    const server = http.createServer(app);
    io = startChat(server);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    url = `http://127.0.0.1:${server.address().port}`;
});
afterAll(async () => {
    await io.close();
    await stopDB();
});
beforeEach(async () => {
    await clearDB();
    negar = await createUser("negar");
    sina = await createUser("sina");
});
afterEach(() => {
    sockets.forEach((socket) => socket.disconnect());
    sockets = [];
});

const open = (token) =>
    new Promise((resolve, reject) => {
        const socket = connect(url, { auth: { token }, forceNew: true, reconnection: false });
        sockets.push(socket);
        socket.on("connect", () => resolve(socket));
        socket.on("connect_error", reject);
    });
const login = (user) => open(user.header.replace("Bearer ", ""));
const once = (socket, event) => new Promise((resolve) => socket.once(event, resolve));
const get = (path, who) => request(app).get(`/api/chat${path}`).set("Authorization", who.header);

test("needs a valid token to connect", async () => {
    await expect(open("fake")).rejects.toThrow("Please log in first.");
    await expect(open(undefined)).rejects.toThrow("Please log in first.");
});

test("delivers a message in under 500 ms", async () => {
    const [a, b] = await Promise.all([login(negar), login(sina)]);
    const received = once(b, "receive_message");
    const start = Date.now();
    // A fake senderId must be ignored
    const reply = await a.emitWithAck("message_send", { receiverId: sina.id, text: "Hi!", senderId: sina.id });

    expect(await received).toMatchObject({ text: "Hi!", senderId: negar.id });
    expect(Date.now() - start).toBeLessThan(500);
    expect(reply.ok).toBe(true);
});

test("the sender's open chat gets the message once", async () => {
    const a = await login(negar);
    await a.emitWithAck("room_join", { peerId: sina.id });
    const seen = [];
    a.on("receive_message", (message) => seen.push(message.text));
    await a.emitWithAck("message_send", { receiverId: sina.id, text: "one" });
    await a.emitWithAck("room_join", { peerId: sina.id }); // wait for one more round trip
    expect(seen).toEqual(["one"]);
});

test("blocks money offers and saves them for the admin", async () => {
    const [a, b] = await Promise.all([login(negar), login(sina)]);
    const seen = [];
    b.on("receive_message", (message) => seen.push(message.text));
    const blocked = once(a, "message_blocked");

    const reply = await a.emitWithAck("message_send", { receiverId: sina.id, text: "۲۰۰ تومان نقد می‌دم" });
    await a.emitWithAck("message_send", { receiverId: sina.id, text: "ok, credits then" });
    await b.emitWithAck("room_join", { peerId: negar.id });

    expect(reply).toMatchObject({ ok: false, blocked: true });
    expect((await blocked).reason).toBe("Real money offer");
    expect(seen).toEqual(["ok, credits then"]);
    expect(await Message.findOne({ isFlagged: true })).toMatchObject({ flagReason: "Real money offer" });
    expect((await get(`/${sina.id}`, negar)).body.messages).toHaveLength(1);
});

test("refuses empty messages, strangers and links to other sites", async () => {
    const a = await login(negar);
    const send = (data) => a.emitWithAck("message_send", data);
    expect((await send({ receiverId: sina.id, text: "  " })).ok).toBe(false);
    expect((await send({ receiverId: "abc", text: "hi" })).ok).toBe(false);
    expect((await send({ receiverId: negar.id, text: "hi" })).ok).toBe(false);
    expect((await send({ receiverId: sina.id, attachmentUrl: "https://evil.com/a.png" })).ok).toBe(false);
    expect((await send(null)).ok).toBe(false);
    expect(await Message.countDocuments()).toBe(0);
});

test("lists conversations and history, only for the people in them", async () => {
    const ali = await createUser("ali");
    const add = (from, to, text) => Message.create({ senderId: from.id, receiverId: to.id, text });
    await add(negar, sina, "first");
    await add(sina, negar, "second");
    await add(ali, sina, "secret");

    const { body: chats } = await get("/conversations", negar);
    expect(chats).toHaveLength(1);
    expect(chats[0].peer.fullName).toBe("sina");
    expect(chats[0].lastMessage.text).toBe("second");

    const { body } = await get(`/${sina.id}`, negar);
    expect(body.messages.map((message) => message.text)).toEqual(["first", "second"]);
    expect((await request(app).get(`/api/chat/${sina.id}`)).status).toBe(401);
});

test("uploads an image that can be sent in a message", async () => {
    const res = await request(app)
        .post("/api/chat/upload")
        .set("Authorization", negar.header)
        .attach("file", PNG, "homework.png");
    expect(res.status).toBe(201);
    expect(res.body.attachmentType).toBe("image");
    expect((await request(app).get(res.body.attachmentUrl)).status).toBe(200);

    const a = await login(negar);
    const reply = await a.emitWithAck("message_send", { receiverId: sina.id, ...res.body });
    expect(reply.message.attachmentType).toBe("image");
});

test("refuses fake, big and missing files", async () => {
    const post = () => request(app).post("/api/chat/upload").set("Authorization", negar.header);
    expect((await post().attach("file", Buffer.from("<script>"), "photo.png")).status).toBe(400);
    const big = Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]);
    expect((await post().attach("file", big, "big.png")).status).toBe(400);
    expect((await post()).status).toBe(400);
});

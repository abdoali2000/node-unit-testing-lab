const request = require("supertest");
const app = require("../index");
const userModel = require("../models/user");
const todoModel = require("../models/todo");
const jwt = require("jsonwebtoken");

describe("lab testing:", () => {
  let token;
  let userId;
  let testTodoId;

  beforeAll(async () => {
    await userModel.deleteMany();
    await todoModel.deleteMany();

    const user = await userModel.create({
      name: "abdelrahman",
      email: "test@test.com",
      password: "hashed_password",
    });
    userId = user._id;
    token = jwt.sign(
      { id: userId, name: user.name },
      process.env.SECRET || "test_secret",
    );
  });

  describe("users routes:", () => {
    it("(GET /user/search) should respond with the correct user with the name requested", async () => {
      const res = await request(app)
        .get("/user/search")
        .query({ name: "abdelrahman" });

      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe("abdelrahman");
    });

    it("GET /user/search with invalid name should respond with status 404 and the message", async () => {
      const res = await request(app)
        .get("/user/search")
        .query({ name: "wrong_name" });

      expect(res.status).toBe(404);
      expect(res.body.message).toBe("There is no user with name: wrong_name");
    });
  });

  describe("todos routes:", () => {
    beforeEach(async () => {
      const todo = await todoModel.create({
        title: "Initial Title",
        userId: userId,
      });
      testTodoId = todo._id.toString();
    });

    it("(PATCH /todo/:id) without title with id only should respond with res status 400 and a message", async () => {
      const res = await request(app)
        .patch(`/todo/${testTodoId}`)
        .set("Authorization", token)
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.message).toBe("must provide title and id to edit todo");
    });

    it("(PATCH /todo/:id) with id and title should respond with status 200 and the new todo", async () => {
      const res = await request(app)
        .patch(`/todo/${testTodoId}`)
        .set("Authorization", token)
        .send({ title: "Updated Title" });

      expect(res.status).toBe(200);
      expect(res.body.data.title).toBe("Updated Title");
    });

    it("(GET /todo/user) should respond with the user's all todos", async () => {
      const res = await request(app)
        .get("/todo/user")
        .set("Authorization", token);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it("(GET /todo/user) for a user hasn't any todo, should respond with status 200 and a message", async () => {
      await todoModel.deleteMany({ userId: userId });

      const res = await request(app)
        .get("/todo/user")
        .set("Authorization", token);

      expect(res.status).toBe(200);
      expect(res.body.message).toBe("Couldn't find any todos for this user");
    });
  });
});

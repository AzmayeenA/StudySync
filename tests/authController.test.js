jest.mock("bcryptjs", () => ({
    hash: jest.fn(),
    compare: jest.fn()
}));

jest.mock("../src/models/User", () => ({
    findOne: jest.fn(),
    create: jest.fn()
}));

const bcrypt = require("bcryptjs");
const User = require("../src/models/User");
const { registerUser, loginUser } = require("../src/controllers/authController");

const makeResponse = () => {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
};

describe("authController", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        process.env.JWT_SECRET = "unit-test-secret";
    });

    // TC-02: invalid email must be rejected.
    test("TC-02 rejects registration with an invalid email", async () => {
        const req = {
            body: { name: "Test Student", email: "not-an-email", password: "Password123" }
        };
        const res = makeResponse();

        await registerUser(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({
            message: "Please provide a valid email address."
        });
        expect(User.create).not.toHaveBeenCalled();
    });

    // Table-driven boundary test: password minimum is 8 characters.
    test.each([
        [7, 400, false],
        [8, 201, true]
    ])(
        "registration password boundary: %i characters returns HTTP %i",
        async (length, expectedStatus, shouldCreate) => {
            const password = "x".repeat(length);
            User.findOne.mockResolvedValue(null);
            bcrypt.hash.mockResolvedValue("hashed-password");
            User.create.mockResolvedValue({
                _id: "user-123",
                name: "Test Student",
                email: "student@example.com"
            });

            const req = {
                body: { name: "Test Student", email: "student@example.com", password }
            };
            const res = makeResponse();

            await registerUser(req, res);

            expect(res.status).toHaveBeenCalledWith(expectedStatus);
            if (shouldCreate) {
                expect(bcrypt.hash).toHaveBeenCalledWith(password, 12);
                expect(User.create).toHaveBeenCalledWith({
                    name: "Test Student",
                    email: "student@example.com",
                    password: "hashed-password"
                });
            } else {
                expect(User.create).not.toHaveBeenCalled();
            }
        }
    );

    // TC-04: incorrect password must not authenticate.
    test("TC-04 rejects login when the password does not match", async () => {
        const user = {
            _id: { toString: () => "user-123" },
            password: "stored-hash"
        };
        const query = { select: jest.fn().mockResolvedValue(user) };
        User.findOne.mockReturnValue(query);
        bcrypt.compare.mockResolvedValue(false);

        const req = {
            body: { email: "student@example.com", password: "WrongPassword" }
        };
        const res = makeResponse();

        await loginUser(req, res);

        expect(bcrypt.compare).toHaveBeenCalledWith("WrongPassword", "stored-hash");
        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({
            message: "Invalid email or password."
        });
    });
});

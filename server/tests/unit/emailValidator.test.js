const { isUniversityEmail } = require("../../utils/validators");

describe("University Email Validator", () => {
    test("accepts valid .edu university emails", () => {
        expect(isUniversityEmail("negar@art.edu")).toBe(true);
        expect(isUniversityEmail("Sina.Test@aut.edu")).toBe(true);
    });

    test("rejects non-.edu emails and invalid formats", () => {
        expect(isUniversityEmail("test@gmail.com")).toBe(false);
        expect(isUniversityEmail("user@yahoo.ir")).toBe(false);
        expect(isUniversityEmail("invalid-email")).toBe(false);
        expect(isUniversityEmail("")).toBe(false);
    });
});

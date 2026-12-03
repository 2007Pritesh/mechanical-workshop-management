/**
 * ============================================================================
 * validation.js - Shared Form & Business Rule Validators
 * ============================================================================
 * Centralizes validation logic so inventory, issue, return, and student forms
 * enforce consistent rules and show clear beginner-friendly error messages.
 */

(function (global) {
  "use strict";

  const Validator = {
    validateTool(toolInput, existingTools, isEdit = false, originalId = "") {
      const errors = [];
      const id = (toolInput.id || "").trim().toUpperCase();
      const name = (toolInput.name || "").trim();
      const category = (toolInput.category || "").trim();
      const location = (toolInput.location || "").trim();
      const totalQty = Number(toolInput.totalQty);
      const availableQty = Number(toolInput.availableQty);

      if (!id) errors.push("Tool ID is required.");
      if (!name) errors.push("Tool Name is required.");
      if (!category) errors.push("Category is required.");
      if (!location) errors.push("Storage Location is required.");

      if (!Number.isInteger(totalQty) || totalQty < 0) {
        errors.push("Total Quantity must be a whole number (0 or greater).");
      }

      if (!Number.isInteger(availableQty) || availableQty < 0) {
        errors.push("Available Quantity cannot be negative.");
      }

      if (availableQty > totalQty) {
        errors.push("Available Quantity cannot exceed Total Quantity.");
      }

      const duplicate = existingTools.some(
        (t) => t.id.toUpperCase() === id && (!isEdit || t.id.toUpperCase() !== originalId.toUpperCase())
      );
      if (duplicate) {
        errors.push(`Tool ID "${id}" already exists. Please use a unique ID.`);
      }

      return { valid: errors.length === 0, errors };
    },

    validateStudent(studentInput, existingStudents, isEdit = false, originalId = "") {
      const errors = [];
      const id = (studentInput.id || "").trim().toUpperCase();
      const name = (studentInput.name || "").trim();
      const department = (studentInput.department || "").trim();
      const year = (studentInput.year || "").trim();
      const division = (studentInput.division || "").trim();
      const mobile = (studentInput.mobile || "").trim();

      if (!id) errors.push("Student ID is required.");
      if (!name) errors.push("Full Name is required.");
      if (!department) errors.push("Department is required.");
      if (!year) errors.push("Academic Year is required.");
      if (!division) errors.push("Division is required.");

      if (!/^\d{10}$/.test(mobile)) {
        errors.push("Mobile Number must be a valid 10-digit number.");
      }

      const duplicate = existingStudents.some(
        (s) => s.id.toUpperCase() === id && (!isEdit || s.id.toUpperCase() !== originalId.toUpperCase())
      );
      if (duplicate) {
        errors.push(`Student ID "${id}" is already registered.`);
      }

      return { valid: errors.length === 0, errors };
    },

    validateIssue({ student, tool, quantity, issueDate, expectedReturnDate }) {
      const errors = [];
      const qty = Number(quantity);

      if (!student) errors.push("Please select a registered student.");
      if (!tool) errors.push("Please select a tool from inventory.");

      if (!Number.isInteger(qty) || qty <= 0) {
        errors.push("Quantity must be a positive whole number (at least 1).");
      } else if (tool && tool.availableQty <= 0) {
        errors.push(`"${tool.name}" is currently out of stock (0 available).`);
      } else if (tool && qty > tool.availableQty) {
        errors.push(`Only ${tool.availableQty} unit(s) of "${tool.name}" are available.`);
      }

      if (!issueDate) errors.push("Issue Date is required.");
      if (!expectedReturnDate) errors.push("Expected Return Date is required.");

      if (issueDate && expectedReturnDate && expectedReturnDate < issueDate) {
        errors.push("Expected Return Date cannot be earlier than the Issue Date.");
      }

      return { valid: errors.length === 0, errors };
    },

    validateReturn({ issueRecord, returnQty, condition, returnDate }) {
      const errors = [];
      const qty = Number(returnQty);

      if (!issueRecord) {
        errors.push("Please select an active issue record.");
        return { valid: false, errors };
      }

      if (issueRecord.remainingQty <= 0 || issueRecord.status === "Returned") {
        errors.push("This issue record has already been fully returned.");
      }

      if (!Number.isInteger(qty) || qty <= 0) {
        errors.push("Return Quantity must be a positive whole number (at least 1).");
      } else if (qty > issueRecord.remainingQty) {
        errors.push(
          `Return Quantity (${qty}) cannot exceed Remaining Quantity (${issueRecord.remainingQty}).`
        );
      }

      if (!["GOOD", "DAMAGED", "MISSING"].includes(condition)) {
        errors.push("Please select a valid return condition (Good, Damaged, or Missing).");
      }

      if (!returnDate) {
        errors.push("Return Date is required.");
      } else if (issueRecord.issueDate && returnDate < issueRecord.issueDate) {
        errors.push("Return Date cannot be earlier than the Issue Date.");
      }

      return { valid: errors.length === 0, errors };
    }
  };

  global.Validator = Validator;
})(window);

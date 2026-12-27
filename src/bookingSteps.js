import { cash } from "./Forms";

export function nextStep(v, owner) {
  const balance = v.quote - v.paid;
  switch (v.status) {
    case "Requested":
    case "Under review":
      return owner
        ? "Review the request in Bookings. Select Quote on its row, enter the price in RWF and submit. If you cannot provide care, select Reject and give a reason."
        : "The owner will review your request. Check Bookings for a quotation. Open View details when the status changes to Awaiting confirmation.";
    case "Awaiting confirmation":
      return owner
        ? "The client needs to accept the quotation or request changes. Check Bookings for their response before recording payment."
        : "Review the amount in Bookings under View details. Select Accept quotation to continue, or open Revise to request changes.";
    case "Awaiting payment":
      return owner
        ? "Balance due is " + cash(balance) + ". Once you receive funds, open Payments, select View details and expand Record payment. Enter the amount received, method and unique reference."
        : "The remaining balance is " + cash(balance) + ". Follow the payment instructions in Payments under View details. If you already paid, wait for the owner to record it and check there for your receipt.";
    case "Awaiting approval":
      return owner
        ? "No balance remains. Review the details in Bookings and select Approve booking to confirm care."
        : "No balance remains. The owner will approve the booking. Check Bookings for Confirmed and Payments for any receipts.";
    case "Confirmed":
    case "Scheduled":
      return owner
        ? "Confirm the visit time with the client by phone. When care begins, open Bookings, select View details and choose Start care."
        : "Confirm the visit time with the care team. Check Bookings for preparation instructions and Payments for your receipts.";
    case "In progress":
      return owner
        ? "When care ends, open Bookings, enter the care summary and any follow-up instructions, then select Complete booking."
        : "Care is underway. When the booking is completed, open Bookings to read the care summary and follow-up instructions.";
    case "Completed":
      if (balance > 0) return nextStep({...v, status:"Awaiting payment"}, owner);
      if (!owner && !v.rating) return "Read the care summary in Bookings. To rate your visit, open Feedback, select View details and choose Send feedback.";
      return "Care is complete. Check Bookings for the care summary and Payments for receipts. No further approval is needed.";
    case "Cancelled":
    case "Declined":
      return "This request is closed. Open View details in Bookings to check the reason and Booking history. No further approval is needed.";
    default:
      return "Check Booking history for the latest update.";
  }
}

export function guestStep(status) {
  switch (status) {
    case "Requested":
    case "Under review":
      return "The owner will review your request. The care team will contact you by phone about the quote.";
    case "Awaiting payment":
      return "Confirm the quote and payment instructions with the care team by phone. If you already paid, wait for the owner to record it.";
    case "Awaiting approval":
      return "The owner will review the payment and confirm the booking. Check back for Confirmed.";
    case "Confirmed":
    case "Scheduled":
      return "Confirm your visit time with the care team by phone.";
    case "In progress":
      return "Care has started. Check back for completion.";
    default:
      return "Contact the care team by phone with your reference if you have questions.";
  }
}

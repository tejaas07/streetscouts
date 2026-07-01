import ApiError from "../../utils/ApiError.js";

const SUPPORTED_CURRENCIES = ["EUR", "USD", "GBP"];
class Price {
  constructor(amount, currency) {
    this.amount = amount;
    this.currency = currency;
    Object.freeze(this);
  }

  static create(amountInput, currencyInput = "EUR") {
    const amount = Number(amountInput);
    const currency = String(currencyInput).toUpperCase();

    if (Number.isNaN(amount) || amount < 0) {
      throw new ApiError(400, "price.amount must be a non-negative number");
    }
    if (!SUPPORTED_CURRENCIES.includes(currency)) {
      throw new ApiError(400, `price.currency must be one of: ${SUPPORTED_CURRENCIES.join(", ")}`);
    }

    return new Price(amount, currency);
  }
}

export { SUPPORTED_CURRENCIES };
export default Price;

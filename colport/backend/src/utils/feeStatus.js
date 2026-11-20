const toMoney = (value) => {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return 0;
  return num;
};

const deriveFeeStatus = ({ totalAmount, paidAmount, balance }) => {
  const total = Math.max(toMoney(totalAmount), 0);
  const paid = Math.max(toMoney(paidAmount), 0);
  const computedBalance = Math.max(
    balance === undefined || balance === null ? total - paid : toMoney(balance),
    0
  );

  if (total <= 0) {
    return paid > 0 ? 'Fully Paid' : 'Not Paid';
  }

  if (paid <= 0) return 'Not Paid';
  if (computedBalance <= 0 || paid >= total) return 'Fully Paid';
  return 'Paying';
};

const normalizeFeeAccount = (account = {}) => {
  const totalAmount = Math.max(toMoney(account.totalAmount), 0);
  const paidAmount = Math.max(toMoney(account.paidAmount), 0);
  const balance = Math.max(
    account.balance === undefined || account.balance === null ? totalAmount - paidAmount : toMoney(account.balance),
    0
  );

  return {
    ...account,
    totalAmount,
    paidAmount,
    balance,
    status: deriveFeeStatus({ totalAmount, paidAmount, balance })
  };
};

module.exports = { deriveFeeStatus, normalizeFeeAccount };

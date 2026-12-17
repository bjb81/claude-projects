// Database connection for My Minis. Both values are public by design: the Supabase
// publishable key is meant for browser code, and row level security guards the data.
// Never put the secret or service role key here. GitHub repository variables
// NF_SUPABASE_URL and NF_SUPABASE_KEY, if set, replace these at publish time.
window.NF_CONFIG = {
  supabaseUrl: 'https://sjmzulwfgmwcioekhikq.supabase.co',
  supabaseKey: 'sb_publishable_EWV48gCwT5aPkHHOeR_dkQ_tvR-BAO0'
};

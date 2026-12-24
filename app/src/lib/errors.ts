/** Database refusals in words the owner can read; the original goes to the console. */
interface DbError { message: string; code?: string }

const BY_CODE: Record<string, string> = {
  "23505": "C'è già una riga uguale: ricarica la pagina e controlla.",
  "23514": "Un valore non è valido (troppo lungo o fuori misura): controlla e riprova.",
  "23502": "Manca un dato obbligatorio: controlla e riprova.",
  "22P02": "Un valore non è scritto nel modo giusto: controlla e riprova.",
  "22003": "Un numero è troppo grande: controlla e riprova.",
  "42501": "Il tuo accesso non permette questa operazione: esci e rientra.",
  PGRST301: "L'accesso è scaduto: esci e rientra.",
  PGRST303: "L'accesso è scaduto: esci e rientra.",
};

export function dbError(error: DbError): Error {
  console.error(error);
  // No code = the request never got an answer: friendlyError() (common/app) explains a lost connection.
  if (!error.code) return new Error(error.message);
  return new Error(BY_CODE[error.code] ?? "Non è stato possibile salvare o leggere i dati. Riprova tra poco.");
}

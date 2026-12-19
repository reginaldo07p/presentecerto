import { handleVercelApiRequest } from "../server/bearpay/routes";

export default {
  fetch(request: Request): Promise<Response> {
    return handleVercelApiRequest(request);
  },
};

import express from "express";
import { graficaIndividualporcomunaypuesto,graficaIndividualporcomuna,graficaIndividualporcomunageneral,graficaIndividualporcomunaypuestogeneral,descargarExcelGeneral} from "../controllers/graficaController.js";

const router = express.Router();
router.get("/comunaspuesto/:userId", graficaIndividualporcomunaypuesto);
router.get("/comunas/:userId", graficaIndividualporcomuna);
router.get("/comunasgeneral", graficaIndividualporcomunageneral);
router.get("/comunaspuestogeneral", graficaIndividualporcomunaypuestogeneral);
router.get("/descargarexcelgeneral", descargarExcelGeneral);

export default router;



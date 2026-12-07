import _ from 'lodash';

function mapIssueToVersion(issue) {
    let description = _.get(issue, "description", "");
    let descriptionSplit = description.split("|");
    let dateLivraisons;
    if(_.size(descriptionSplit) === 2){
        dateLivraisons = JSON.parse(descriptionSplit[1])
        issue.description = descriptionSplit[0];
    }else{
        dateLivraisons = {
            "RM":{
                "prevue":"",
                "realisee":"",
                "etat":"A définir"
            },
            "PREX":{
                "prevue":"",
                "realisee":"",
                "etat":"A définir"
            },
            "PROD":{
                "prevue":"",
                "realisee":"",
                "etat":"A définir"
            }
        }
    }
    return {...issue , "dateLivraisons":dateLivraisons};
}

export {mapIssueToVersion};